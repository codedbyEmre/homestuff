FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
# Packages first, so a change in the code does not download them again.
COPY HomeStuff.Api/HomeStuff.Api.csproj HomeStuff.Api/
RUN dotnet restore HomeStuff.Api
COPY HomeStuff.Api HomeStuff.Api
RUN dotnet publish HomeStuff.Api --no-restore -p:UseAppHost=false -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=3s --start-period=30s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
ENTRYPOINT ["dotnet", "HomeStuff.Api.dll"]
