# 运行镜像：只承载已打包的 jar（jar 在本地用 JDK 22 打包后上传，见 README.md）
# 这样服务器上无需安装 Maven/JDK，也不需要在服务器上重新拉依赖。
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY app.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
