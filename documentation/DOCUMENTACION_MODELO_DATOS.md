# Documentación del Modelo de Datos

## Descripción General

Este documento describe el modelo de datos del sistema de gestión de reclutamiento y selección de personal. El sistema está diseñado para gestionar candidatos, empresas, posiciones de trabajo, flujos de entrevistas y aplicaciones.

## Diagrama del Modelo de Datos

```mermaid
erDiagram
    Candidate ||--o{ Education : "tiene"
    Candidate ||--o{ WorkExperience : "tiene"
    Candidate ||--o{ Resume : "tiene"
    Candidate ||--o{ Application : "aplica"
    
    Company ||--o{ Employee : "emplea"
    Company ||--o{ Position : "ofrece"
    
    InterviewFlow ||--o{ InterviewStep : "contiene"
    InterviewFlow ||--o{ Position : "define"
    
    InterviewType ||--o{ InterviewStep : "define"
    
    InterviewStep ||--o{ Application : "procesa"
    InterviewStep ||--o{ Interview : "realiza"
    
    Position ||--o{ Application : "recibe"
    
    Application ||--o{ Interview : "genera"
    
    Employee ||--o{ Interview : "conduce"
    
    Candidate {
        int id PK
        string firstName
        string lastName
        string email UK
        string phone
        string address
    }
    
    Education {
        int id PK
        string institution
        string title
        datetime startDate
        datetime endDate
        int candidateId FK
    }
    
    WorkExperience {
        int id PK
        string company
        string position
        string description
        datetime startDate
        datetime endDate
        int candidateId FK
    }
    
    Resume {
        int id PK
        string filePath
        string fileType
        datetime uploadDate
        int candidateId FK
    }
    
    Company {
        int id PK
        string name UK
    }
    
    Employee {
        int id PK
        int companyId FK
        string name
        string email UK
        string role
        boolean isActive
    }
    
    InterviewType {
        int id PK
        string name
        string description
    }
    
    InterviewFlow {
        int id PK
        string description
    }
    
    InterviewStep {
        int id PK
        int interviewFlowId FK
        int interviewTypeId FK
        string name
        int orderIndex
    }
    
    Position {
        int id PK
        int companyId FK
        int interviewFlowId FK
        string title
        string description
        string status
        boolean isVisible
        string location
        string jobDescription
        string requirements
        string responsibilities
        float salaryMin
        float salaryMax
        string employmentType
        string benefits
        string companyDescription
        datetime applicationDeadline
        string contactInfo
    }
    
    Application {
        int id PK
        int positionId FK
        int candidateId FK
        datetime applicationDate
        int currentInterviewStep FK
        string notes
    }
    
    Interview {
        int id PK
        int applicationId FK
        int interviewStepId FK
        int employeeId FK
        datetime interviewDate
        string result
        int score
        string notes
    }
```

## Modelos de Datos

### 1. Candidate (Candidato)

Representa a un candidato que puede aplicar a posiciones de trabajo.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del candidato
- `firstName` (String, VarChar(100)): Nombre del candidato
- `lastName` (String, VarChar(100)): Apellido del candidato
- `email` (String, VarChar(255), Unique): Correo electrónico único del candidato
- `phone` (String?, VarChar(15), Opcional): Número de teléfono
- `address` (String?, VarChar(100), Opcional): Dirección del candidato

**Relaciones:**
- `educations` (One-to-Many): Lista de formaciones académicas del candidato
- `workExperiences` (One-to-Many): Lista de experiencias laborales del candidato
- `resumes` (One-to-Many): Lista de currículums subidos por el candidato
- `applications` (One-to-Many): Lista de aplicaciones realizadas por el candidato

---

### 2. Education (Educación)

Representa la formación académica de un candidato.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la educación
- `institution` (String, VarChar(100)): Nombre de la institución educativa
- `title` (String, VarChar(250)): Título o grado obtenido
- `startDate` (DateTime): Fecha de inicio de los estudios
- `endDate` (DateTime?, Opcional): Fecha de finalización de los estudios (null si está en curso)
- `candidateId` (Int, FK): Referencia al candidato propietario

**Relaciones:**
- `candidate` (Many-to-One): Candidato al que pertenece esta educación

---

### 3. WorkExperience (Experiencia Laboral)

Representa la experiencia laboral previa de un candidato.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la experiencia laboral
- `company` (String, VarChar(100)): Nombre de la empresa donde trabajó
- `position` (String, VarChar(100)): Posición o cargo ocupado
- `description` (String?, VarChar(200), Opcional): Descripción de las responsabilidades
- `startDate` (DateTime): Fecha de inicio del trabajo
- `endDate` (DateTime?, Opcional): Fecha de finalización (null si es trabajo actual)
- `candidateId` (Int, FK): Referencia al candidato propietario

**Relaciones:**
- `candidate` (Many-to-One): Candidato al que pertenece esta experiencia

---

### 4. Resume (Currículum)

Representa un archivo de currículum subido por un candidato.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del currículum
- `filePath` (String, VarChar(500)): Ruta del archivo en el sistema
- `fileType` (String, VarChar(50)): Tipo de archivo (PDF, DOC, etc.)
- `uploadDate` (DateTime): Fecha y hora de subida del archivo
- `candidateId` (Int, FK): Referencia al candidato propietario

**Relaciones:**
- `candidate` (Many-to-One): Candidato que subió el currículum

---

### 5. Company (Empresa)

Representa una empresa que publica posiciones de trabajo.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la empresa
- `name` (String, Unique): Nombre único de la empresa

**Relaciones:**
- `employees` (One-to-Many): Lista de empleados de la empresa
- `positions` (One-to-Many): Lista de posiciones ofrecidas por la empresa

---

### 6. Employee (Empleado)

Representa un empleado de una empresa que puede conducir entrevistas.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del empleado
- `companyId` (Int, FK): Referencia a la empresa
- `name` (String): Nombre del empleado
- `email` (String, Unique): Correo electrónico único del empleado
- `role` (String): Rol o cargo del empleado
- `isActive` (Boolean, Default: true): Indica si el empleado está activo

**Relaciones:**
- `company` (Many-to-One): Empresa a la que pertenece el empleado
- `interviews` (One-to-Many): Lista de entrevistas conducidas por el empleado

---

### 7. InterviewType (Tipo de Entrevista)

Define los diferentes tipos de entrevistas disponibles (técnica, cultural, HR, etc.).

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del tipo de entrevista
- `name` (String): Nombre del tipo de entrevista
- `description` (String?, Opcional): Descripción del tipo de entrevista

**Relaciones:**
- `interviewSteps` (One-to-Many): Pasos de entrevista que usan este tipo

---

### 8. InterviewFlow (Flujo de Entrevista)

Representa un flujo completo de entrevistas que se aplica a una posición.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del flujo
- `description` (String?, Opcional): Descripción del flujo de entrevista

**Relaciones:**
- `interviewSteps` (One-to-Many): Pasos que componen el flujo
- `positions` (One-to-Many): Posiciones que usan este flujo

---

### 9. InterviewStep (Paso de Entrevista)

Representa un paso individual dentro de un flujo de entrevista.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único del paso
- `interviewFlowId` (Int, FK): Referencia al flujo de entrevista
- `interviewTypeId` (Int, FK): Referencia al tipo de entrevista
- `name` (String): Nombre del paso
- `orderIndex` (Int): Orden del paso dentro del flujo

**Relaciones:**
- `interviewFlow` (Many-to-One): Flujo al que pertenece este paso
- `interviewType` (Many-to-One): Tipo de entrevista de este paso
- `applications` (One-to-Many): Aplicaciones que están en este paso
- `interviews` (One-to-Many): Entrevistas realizadas en este paso

---

### 10. Position (Posición de Trabajo)

Representa una posición de trabajo ofrecida por una empresa.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la posición
- `companyId` (Int, FK): Referencia a la empresa que ofrece la posición
- `interviewFlowId` (Int, FK): Referencia al flujo de entrevista aplicado
- `title` (String): Título de la posición
- `description` (String): Descripción breve de la posición
- `status` (String, Default: "Draft"): Estado de la posición (Draft, Published, Closed, etc.)
- `isVisible` (Boolean, Default: false): Indica si la posición es visible públicamente
- `location` (String): Ubicación de la posición
- `jobDescription` (String): Descripción detallada del trabajo
- `requirements` (String?, Opcional): Requisitos para la posición
- `responsibilities` (String?, Opcional): Responsabilidades del puesto
- `salaryMin` (Float?, Opcional): Salario mínimo ofrecido
- `salaryMax` (Float?, Opcional): Salario máximo ofrecido
- `employmentType` (String?, Opcional): Tipo de empleo (Full-time, Part-time, Contract, etc.)
- `benefits` (String?, Opcional): Beneficios ofrecidos
- `companyDescription` (String?, Opcional): Descripción de la empresa
- `applicationDeadline` (DateTime?, Opcional): Fecha límite para aplicar
- `contactInfo` (String?, Opcional): Información de contacto

**Relaciones:**
- `company` (Many-to-One): Empresa que ofrece la posición
- `interviewFlow` (Many-to-One): Flujo de entrevista aplicado
- `applications` (One-to-Many): Aplicaciones recibidas para esta posición

---

### 11. Application (Aplicación)

Representa una aplicación de un candidato a una posición.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la aplicación
- `positionId` (Int, FK): Referencia a la posición aplicada
- `candidateId` (Int, FK): Referencia al candidato que aplica
- `applicationDate` (DateTime): Fecha y hora de la aplicación
- `currentInterviewStep` (Int, FK): Referencia al paso actual del proceso
- `notes` (String?, Opcional): Notas adicionales sobre la aplicación

**Relaciones:**
- `position` (Many-to-One): Posición a la que se aplicó
- `candidate` (Many-to-One): Candidato que realizó la aplicación
- `interviewStep` (Many-to-One): Paso actual del proceso de entrevista
- `interviews` (One-to-Many): Entrevistas realizadas para esta aplicación

---

### 12. Interview (Entrevista)

Representa una entrevista individual realizada como parte del proceso de selección.

**Campos:**
- `id` (Int, PK, Auto-increment): Identificador único de la entrevista
- `applicationId` (Int, FK): Referencia a la aplicación relacionada
- `interviewStepId` (Int, FK): Referencia al paso de entrevista
- `employeeId` (Int, FK): Referencia al empleado que conduce la entrevista
- `interviewDate` (DateTime): Fecha y hora de la entrevista
- `result` (String?, Opcional): Resultado de la entrevista (Approved, Rejected, Pending, etc.)
- `score` (Int?, Opcional): Puntuación numérica de la entrevista
- `notes` (String?, Opcional): Notas sobre la entrevista

**Relaciones:**
- `application` (Many-to-One): Aplicación relacionada
- `interviewStep` (Many-to-One): Paso de entrevista en el que se realizó
- `employee` (Many-to-One): Empleado que condujo la entrevista

---

## Resumen de Relaciones

### Relaciones One-to-Many (1:N)

1. **Candidate → Education**: Un candidato puede tener múltiples formaciones
2. **Candidate → WorkExperience**: Un candidato puede tener múltiples experiencias laborales
3. **Candidate → Resume**: Un candidato puede subir múltiples currículums
4. **Candidate → Application**: Un candidato puede aplicar a múltiples posiciones
5. **Company → Employee**: Una empresa puede tener múltiples empleados
6. **Company → Position**: Una empresa puede ofrecer múltiples posiciones
7. **InterviewFlow → InterviewStep**: Un flujo contiene múltiples pasos
8. **InterviewFlow → Position**: Un flujo puede ser usado por múltiples posiciones
9. **InterviewType → InterviewStep**: Un tipo puede ser usado en múltiples pasos
10. **InterviewStep → Application**: Un paso puede tener múltiples aplicaciones
11. **InterviewStep → Interview**: Un paso puede tener múltiples entrevistas
12. **Position → Application**: Una posición puede recibir múltiples aplicaciones
13. **Application → Interview**: Una aplicación puede tener múltiples entrevistas
14. **Employee → Interview**: Un empleado puede conducir múltiples entrevistas

### Relaciones Many-to-One (N:1)

Todas las relaciones inversas de las anteriores son Many-to-One, donde múltiples entidades pertenecen a una sola entidad padre.

---

## Notas de Implementación

- **Base de Datos**: PostgreSQL
- **ORM**: Prisma
- **Campos Opcionales**: Los campos marcados con `?` pueden ser `null`
- **Valores por Defecto**: Algunos campos tienen valores por defecto (ej: `isActive = true`, `status = "Draft"`)
- **Índices Únicos**: Los campos `email` en `Candidate` y `Employee`, y `name` en `Company` tienen restricciones de unicidad
- **Cascada**: Las relaciones están configuradas para mantener la integridad referencial

---

## Flujo de Proceso Típico

1. Una **Company** crea una **Position** y asigna un **InterviewFlow**
2. Un **Candidate** aplica a la **Position**, creando una **Application**
3. La **Application** inicia en el primer **InterviewStep** del **InterviewFlow**
4. Un **Employee** de la **Company** conduce una **Interview** para la **Application**
5. Según el resultado, la **Application** avanza al siguiente **InterviewStep** o se rechaza
6. El proceso continúa hasta completar todos los pasos o rechazar la aplicación

