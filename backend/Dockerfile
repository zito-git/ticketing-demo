# 1단계: JDK로 실행 파일(jar)을 만든다.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# 라이브러리 설정이 그대로면 다음 빌드에서 내려받기를 건너뛴다.
COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN ./gradlew dependencies --no-daemon

# 테스트는 DB가 필요하므로 여기서는 실행하지 않는다.
COPY src src
RUN ./gradlew bootJar --no-daemon

# 2단계: 실행에 필요한 JRE와 jar만 담는다.
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar

# 관리자 권한 없이 실행한다.
RUN useradd --system spring
USER spring

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
