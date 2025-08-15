# Spring Boot Backend Development

### Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Commands](#commands)
4. [API](#api)


### Introduction
This project is now using a Spring Boot backend. The backend is a RESTful API that serves data to the frontend. The backend is written in Kotlin and uses the Spring Boot framework. The backend is responsible for handling all the business logic and data manipulation.


### Project Structure
This Project is now seperated in Modules, so that the backend framework and benchmarking framework can be developed and built separately. The backend module is located in the `spring-backend` directory. The benchmarking module is located in the `bench-runner` directory.
The backend is starting a benchmark by starting the becnhmarking module as a separate process. 
The benchmark module needs to be compiled first before the spring boot backend can start a benchmark. (WIP)


### Commands
To build everything, run the following command:
```bash
./gradlew buildAll
```
```powershell
.\gradlew.bat buildAll
```
For building the backend only, run the following command:
```bash
./gradlew spring-build
```
```ps
.\gradlew.bat spring-build
```
For building the benchmarking module only, run the following command:
```bash
./gradlew bench-build
```
```ps
.\gradlew.bat bench-build
```
To run the backend, run the following command:
```bash
./gradlew start-backend
```
```powershell
.\gradlew.bat start-backend
```


### API
For testing the API we will be using Postman. Join the workspace via this link [Postman Workspace](https://app.getpostman.com/join-team?invite_code=d95f7ece84cc7e4db9c7319b2420627d)


### Documentation
The complete documentation will be handled in GitHub Wiki

