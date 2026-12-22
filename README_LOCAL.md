# Guía de Ejecución Local - Proyecto Reserva de Canchas (Slotly)

El proyecto ha sido completamente reconectado para ejecutarse de manera **100% local**, sin depender de Railway ni servicios en la nube vencidos.

---

## 📌 Resumen de Cambios Realizados

1. **Base de Datos (MySQL Local)**:
   - Apunta a tu servidor MySQL local en el puerto `3306`.
   - Base de datos: `reserva_canchas`.
   - Usuario: `root`
   - Contraseña: `manuelxxx`
   - Archivo configurado: `Backeng-RC/src/main/resources/application.properties`.

2. **Backend (Spring Boot)**:
   - Configurado en el puerto `8080`.
   - Generado el paquete compilado `reservacanchas-0.0.1-SNAPSHOT.jar` con Java 21.
   - Ajustadas las entidades `EntityComplex` y `EntityPitch` para soportar longitudes de URL de imágenes de hasta 2048 caracteres.
   - Documentación Swagger disponible en: `http://localhost:8080/docs`.

3. **Frontend (Angular)**:
   - Variable `urlBase` actualizada en `Frontend-RC/src/app/environments/environment.ts` a:
     ```typescript
     urlBase: 'http://localhost:8080/api'
     ```
   - Build verificado y generado exitosamente.

---

## 🚀 Cómo Iniciar el Proyecto

Tienes scripts automáticos creados en la raíz del proyecto:

### Opción 1: Iniciar Todo en un solo clic
Haz doble clic en el archivo:
- **`iniciar-todo.bat`**
*(Este script abrirá automáticamente dos ventanas: una para el Backend y otra para el Frontend).*

---

### Opción 2: Iniciar Manualmente por Consola

#### 1. Iniciar Backend (Spring Boot en Puerto 8080)
Doble clic en **`iniciar-backend.bat`**  
O desde una terminal PowerShell / CMD:
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.10"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
cd Backeng-RC
java -jar target\reservacanchas-0.0.1-SNAPSHOT.jar
```

#### 2. Iniciar Frontend (Angular en Puerto 4200)
Doble clic en **`iniciar-frontend.bat`**  
O desde una terminal PowerShell / CMD:
```bash
cd Frontend-RC
npm start
```
Luego abre tu navegador en: **`http://localhost:4200`**

---

## 👥 Cuentas de Usuario Existentes en la Base de Datos Local

Puedes iniciar sesión con cualquiera de los usuarios ya registrados en tu base de datos local:

| Nombre | Correo | Rol |
|---|---|---|
| Jose Gerardo Salas Ochoa | `gerazero12345678@gmail.com` | OWNER |
| Carlos | `d1@gmail.com` | OWNER |
| Test Owner | `testowner@test.com` | OWNER |
| Usuario 1 | `1@gmail.com` | CLIENT |
| Pep | `2@gmail.com` | CLIENT |

---

## 🔍 URLs del Sistema en Ejecución

- **Aplicación Frontend**: [http://localhost:4200](http://localhost:4200)
- **API Backend**: [http://localhost:8080/api](http://localhost:8080/api)
- **Documentación Swagger / OpenAPI**: [http://localhost:8080/docs](http://localhost:8080/docs)
- **Healthcheck Actuator**: [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
