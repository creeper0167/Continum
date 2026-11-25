# syntax=docker/dockerfile:1

# ---- Build ----
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Restore first so package downloads are cached until the project file changes.
COPY Continum.Api.csproj ./
RUN dotnet restore Continum.Api.csproj

COPY . .
RUN dotnet publish Continum.Api.csproj -c Release -o /app/publish --no-restore /p:UseAppHost=false

# ---- Runtime ----
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_HTTP_PORTS=8080 \
    ASPNETCORE_ENVIRONMENT=Production \
    ConnectionStrings__Default="Data Source=/app/data/continum.db"

COPY --from=build /app/publish ./

# The SQLite database, uploaded images and audio waiting for transcription live in volumes;
# create the folders owned by the non-root app user so fresh volumes inherit that ownership.
RUN mkdir -p /app/data /app/wwwroot/uploads /app/recordings \
    && chown -R $APP_UID /app/data /app/wwwroot/uploads /app/recordings
USER $APP_UID

EXPOSE 8080
ENTRYPOINT ["dotnet", "Continum.Api.dll"]
