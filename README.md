# 선착순 예매 데모

**좌석 100개에 1,000명이 동시에 예매를 요청하면 정확히 100명만 성공할까?**

아무 장치가 없으면 한 좌석이 여러 명에게 팔린다. 이 프로젝트는 중복 판매를 직접 재현하고, 좌석을 잠그는 **락**을 적용해 결과를 비교한다. 화면에서 버튼을 누르면 서버가 1,000명의 예매를 실제로 실행한다.

| 락 없이 | 락 걸고 |
| --- | --- |
| ![락 없이 예매한 화면. 좌석 100개가 222명에게 팔렸다.](docs/images/without-lock.png) | ![락을 걸고 예매한 화면. 좌석 100개가 정확히 100명에게 팔렸다.](docs/images/with-lock.png) |
| 222명이 성공했고 그중 122건이 중복 판매다. | 정확히 100명이 성공하고 900명은 매진이다. |

## 실험 결과

각 조건을 다섯 번씩 실행해 측정한 값이다. 누가 먼저 처리되는지가 매번 달라 락이 없을 때는 결과도 달라진다.

| 좌석 | 락 | 예매 성공 | 매진 | 처리 오류 | 중복 판매 | 걸린 시간 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 100개 | 없음 | 226\~241건 | 289\~317건 | 443\~484건 | **126\~141건** | 0.52\~0.70초 |
| 100개 | 적용 | 100건 | 900건 | 0건 | **0건** | 0.58\~0.69초 |
| 1,000개 | 없음 | 390\~415건 | 0건 | 585\~610건 | **250\~271건** | 0.94\~1.14초 |
| 1,000개 | 적용 | 1,000건 | 0건 | 0건 | **0건** | 2.44\~2.76초 |

- **중복 판매 건수**는 같은 공연의 예매 기록 수에서 판매된 좌석 수를 뺀 값이다.
- **처리 오류**는 대부분 두 요청이 서로의 락을 기다리다 취소되는 데드락이다. 매진과 구분해 센다.
- 락은 예매를 한 명씩 차례로 처리한다. 저장할 예매가 많은 좌석 1,000개 실험에서는 시간이 더 걸리는 대신 결과가 정확하다.

측정일은 2026년 12월 23일이다. 서버와 DB를 한 컴퓨터에서 실행했으며, 걸린 시간은 컴퓨터에 따라 달라진다.

## 중복 판매가 생기는 과정

| 순서 | 민수 | 영희 |
| ---: | --- | --- |
| 1 | 1번 좌석을 확인한다. 빈자리다. | |
| 2 | | 1번 좌석을 확인한다. 아직 빈자리다. |
| 3 | 1번 좌석을 예매한다. | |
| 4 | | 1번 좌석을 또 예매한다. **중복 판매** |

확인과 저장 사이에 다른 사람이 끼어들 수 있는 것이 원인이다. 락을 걸면 영희는 민수의 저장이 끝날 때까지 기다린 뒤 확인하므로 다음 빈자리를 고른다.

두 방식은 빈 좌석을 조회하는 메서드만 다르다.

```java
// 락 없음
Optional<SeatEntity> findFirstByEventIdAndIsSoldFalseOrderBySeatNumberAsc(Long eventId);

// 락 적용: SELECT ... FOR UPDATE로 조회한다
@Lock(LockModeType.PESSIMISTIC_WRITE)
Optional<SeatEntity> findFirstWithLockByEventIdAndIsSoldFalseOrderBySeatNumberAsc(Long eventId);
```

락의 효과만 비교하기 위해 `bookings.seat_id`에 중복 저장을 막는 `UNIQUE` 제약조건은 걸지 않았다.

## 구조

![브라우저의 요청이 Next.js, Spring Boot, MySQL 순서로 전달되고 결과가 같은 길로 돌아온다.](docs/images/architecture.png)

버튼을 누르면 화면 서버가 요청을 백엔드로 전달한다. 백엔드는 1,000명의 예매를 동시에 실행하고 결과를 같은 길로 돌려준다.

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 백엔드 | Java 21, Spring Boot 4.2, Spring Data JPA, Gradle |
| DB | MySQL 8.4, Docker Compose |
| 화면 | Next.js 16, React 19, Tailwind CSS 4 |

## 실행 방법

Docker만 있으면 DB, 백엔드, 화면을 한 번에 실행할 수 있다.

**1. 프로젝트 루트에 `.env` 파일을 만든다.** 비밀번호는 원하는 값으로 정한다. 이 파일은 커밋하지 않는다.

```properties
ID=root
PASSWORD=원하는_비밀번호
```

**2. 네트워크를 준비한다.** 다른 프로젝트의 nginx와 함께 쓰는 네트워크라서 컴포즈가 만들지 않는다. `docker network ls`에 `agent-network`가 이미 있으면 건너뛴다.

```bash
docker network create agent-network
```

**3. 프로젝트 루트에서 실행한다.** 처음에는 이미지를 만드느라 몇 분 걸릴 수 있다.

```bash
docker compose up -d --build
```

`http://localhost:3000`에서 좌석 수와 예매 방식을 고르고 버튼을 누른다. 코드를 바꾼 뒤에도 같은 명령을 실행하면 반영된다.

**4. 끝낼 때는 컨테이너를 내린다.** 네트워크는 남는다. 실험 데이터는 백엔드를 다시 켤 때 모두 지워지고 빈 테이블이 새로 만들어진다.

```bash
docker compose down
```

| 서비스 | 하는 일 | 내 컴퓨터에서 접속하는 주소 |
| --- | --- | --- |
| `mysql` | 데이터를 저장한다. | `localhost:3306` |
| `backend` | 예매와 실험 API를 처리한다. | `http://localhost:8080` |
| `frontend` | 화면을 보여 준다. | `http://localhost:3000` |

세 컨테이너는 `agent-network`로 연결되며, 서로를 서비스 이름으로 찾는다. 예를 들어 백엔드는 `mysql:3306`으로 DB에 접속한다.

같은 네트워크에 있는 nginx는 화면 컨테이너로 요청을 넘기면 된다. `/api` 요청은 화면 서버가 백엔드로 다시 넘긴다.

```nginx
location / {
    proxy_pass http://ticketing-demo-frontend-1:3000;
}
```

### 코드를 수정하며 실행하기

Java 21과 Node.js 20.9 이상이 필요하다. DB만 컨테이너로 띄우고 백엔드와 화면은 직접 실행한다. 이때도 `agent-network`가 있어야 한다. 백엔드와 화면 컨테이너가 켜져 있으면 포트가 겹치므로 먼저 `docker compose stop backend frontend`로 멈춘다.

```bash
docker compose up -d mysql
```

```bash
cd backend
./gradlew bootRun
```

새 터미널에서 화면을 실행한다.

```bash
cd frontend
npm install
npm run dev
```

## API

| 요청 | 본문 예시 | 하는 일 |
| --- | --- | --- |
| `POST /experiments` | `{"useLock": true, "seatCount": 100}` | 새 공연을 만들고 1,000명의 동시 예매를 실행한 결과를 돌려준다. 좌석 수는 100 또는 1000이다. |
| `POST /bookings` | `{"eventId": 1, "username": "민수"}` | 락을 걸고 한 건을 예매한다. 성공하면 201, 매진이면 409로 응답한다. |

## 데이터 구조

| 테이블 | 저장하는 내용 |
| --- | --- |
| `events` | 공연. 실험할 때마다 하나씩 만들어 실험 회차를 구분한다. |
| `seats` | 공연별 좌석과 현재 판매 상태 |
| `bookings` | 성공한 예매 기록. 이전 기록을 덮어쓰지 않으므로 중복 판매를 확인할 수 있다. |

## 테스트

DB를 실행한 상태에서 실행한다.

```bash
cd backend
./gradlew test
```

`BookingConcurrencyTest`는 1,000명의 동시 예매를 락 없이 한 번, 락을 걸고 한 번 실행해 중복 판매 건수를 확인한다. 테스트를 시작할 때 기존 실험 데이터는 모두 지워진다. 데이터를 남기려면 `application.yml`의 `ddl-auto`를 `update`로 바꾼다.

## 폴더 구조

```txt
backend/             예매와 실험 API, 동시성 테스트
frontend/            실험 결과를 보여 주는 화면
docs/                화면 사진, 구조 그림, 구조 그림을 만드는 코드
docker-compose.yml   DB, 백엔드, 화면을 함께 실행하는 설정
```

화면 설정과 글꼴 라이선스는 [frontend/README.md](frontend/README.md)에 있다.
