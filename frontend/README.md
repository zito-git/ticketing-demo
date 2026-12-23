# 선착순 예매 실험 화면

좌석 100개를 1,000명이 동시에 예매한 결과를 보여 준다. 락 사용 여부와 좌석 수(100개, 1,000개)를 골라 실행하고 결과를 비교한다.

## 실행

백엔드를 먼저 실행한다. 기본 주소는 `http://localhost:8080`이다.

```bash
npm install
npm run dev
```

`http://localhost:3000`에서 확인한다. 백엔드 주소가 다르면 환경 변수 `BACKEND_URL`로 지정한다.

## 화면에 표시하는 값

성공, 매진, 처리 오류, 중복 판매 건수와 좌석별 판매 횟수는 `POST /experiments`가 돌려준 실제 결과다. 점이 움직이는 순서와 시각은 눈으로 볼 수 있게 늘린 연출이다.

## 글꼴

[Pretendard](https://github.com/orioncactus/pretendard)를 사용한다. 라이선스는 `src/fonts/Pretendard-LICENSE.txt`에 있다.
