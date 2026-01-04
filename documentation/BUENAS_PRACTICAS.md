# Buenas Prácticas de Desarrollo - LTI Talent Tracking System

Este documento describe las buenas prácticas de desarrollo de software que se aplican en este proyecto, con ejemplos reales extraídos del código.

## Tabla de Contenidos

1. [Domain-Driven Design (DDD)](#domain-driven-design-ddd)
2. [Principios SOLID](#principios-solid)
3. [DRY (Don't Repeat Yourself)](#dry-dont-repeat-yourself)
4. [Patrones de Diseño](#patrones-de-diseño)

---

## Domain-Driven Design (DDD)

El proyecto sigue una arquitectura basada en Domain-Driven Design, organizando el código en capas bien definidas que separan las responsabilidades del dominio, la aplicación y la presentación.

### Estructura de Capas

El backend está organizado en las siguientes capas:

```
backend/src/
├── domain/          # Capa de Dominio - Entidades y lógica de negocio
├── application/     # Capa de Aplicación - Casos de uso y servicios
├── presentation/    # Capa de Presentación - Controladores y rutas
└── routes/          # Definición de rutas HTTP
```

### Capa de Dominio (Domain Layer)

La capa de dominio contiene las entidades del negocio con su lógica inherente. Cada modelo representa un concepto del dominio y encapsula tanto datos como comportamiento.

**Ejemplo: Modelo Candidate**

```9:33:backend/src/domain/models/Candidate.ts
export class Candidate {
    id?: number;
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    address?: string;
    education: Education[];
    workExperience: WorkExperience[];
    resumes: Resume[];
    applications: Application[];

    constructor(data: any) {
        this.id = data.id;
        this.firstName = data.firstName;
        this.lastName = data.lastName;
        this.email = data.email;
        this.phone = data.phone;
        this.address = data.address;
        this.education = data.education || [];
        this.workExperience = data.workExperience || [];
        this.resumes = data.resumes || [];
        this.applications = data.applications || [];
    }
```

**Características DDD aplicadas:**
- **Entidades ricas**: Los modelos no son simples DTOs, contienen lógica de negocio
- **Agregados**: Candidate actúa como agregado raíz, conteniendo Education, WorkExperience, Resume y Application
- **Métodos de dominio**: Los modelos tienen métodos como `save()` que encapsulan la lógica de persistencia

**Ejemplo: Método save() con lógica de dominio**

```34:127:backend/src/domain/models/Candidate.ts
    async save() {
        const candidateData: any = {};

        // Solo añadir al objeto candidateData los campos que no son undefined
        if (this.firstName !== undefined) candidateData.firstName = this.firstName;
        if (this.lastName !== undefined) candidateData.lastName = this.lastName;
        if (this.email !== undefined) candidateData.email = this.email;
        if (this.phone !== undefined) candidateData.phone = this.phone;
        if (this.address !== undefined) candidateData.address = this.address;

        // Añadir educations si hay alguna para añadir
        if (this.education.length > 0) {
            candidateData.educations = {
                create: this.education.map(edu => ({
                    institution: edu.institution,
                    title: edu.title,
                    startDate: edu.startDate,
                    endDate: edu.endDate
                }))
            };
        }

        // Añadir workExperiences si hay alguna para añadir
        if (this.workExperience.length > 0) {
            candidateData.workExperiences = {
                create: this.workExperience.map(exp => ({
                    company: exp.company,
                    position: exp.position,
                    description: exp.description,
                    startDate: exp.startDate,
                    endDate: exp.endDate
                }))
            };
        }

        // Añadir resumes si hay alguno para añadir
        if (this.resumes.length > 0) {
            candidateData.resumes = {
                create: this.resumes.map(resume => ({
                    filePath: resume.filePath,
                    fileType: resume.fileType
                }))
            };
        }

        // Añadir applications si hay alguna para añadir
        if (this.applications.length > 0) {
            candidateData.applications = {
                create: this.applications.map(app => ({
                    positionId: app.positionId,
                    candidateId: app.candidateId,
                    applicationDate: app.applicationDate,
                    currentInterviewStep: app.currentInterviewStep,
                    notes: app.notes,
                }))
            };
        }

        if (this.id) {
            // Actualizar un candidato existente
            try {
                return await prisma.candidate.update({
                    where: { id: this.id },
                    data: candidateData
                });
            } catch (error: any) {
                console.log(error);
                if (error instanceof Prisma.PrismaClientInitializationError) {
                    // Database connection error
                    throw new Error('No se pudo conectar con la base de datos. Por favor, asegúrese de que el servidor de base de datos esté en ejecución.');
                } else if (error.code === 'P2025') {
                    // Record not found error
                    throw new Error('No se pudo encontrar el registro del candidato con el ID proporcionado.');
                } else {
                    throw error;
                }
            }
        } else {
            // Crear un nuevo candidato
            try {
                const result = await prisma.candidate.create({
                    data: candidateData
                });
                return result;
            } catch (error: any) {
                if (error instanceof Prisma.PrismaClientInitializationError) {
                    // Database connection error
                    throw new Error('No se pudo conectar con la base de datos. Por favor, asegúrese de que el servidor de base de datos esté en ejecución.');
                } else {
                    throw error;
                }
            }
        }
    }
```

### Capa de Aplicación (Application Layer)

La capa de aplicación contiene los casos de uso y orquesta las operaciones entre las entidades del dominio.

**Ejemplo: Servicio de Aplicación**

```7:55:backend/src/application/services/candidateService.ts
export const addCandidate = async (candidateData: any) => {
    try {
        validateCandidateData(candidateData); // Validar los datos del candidato
    } catch (error: any) {
        throw new Error(error);
    }

    const candidate = new Candidate(candidateData); // Crear una instancia del modelo Candidate
    try {
        const savedCandidate = await candidate.save(); // Guardar el candidato en la base de datos
        const candidateId = savedCandidate.id; // Obtener el ID del candidato guardado

        // Guardar la educación del candidato
        if (candidateData.educations) {
            for (const education of candidateData.educations) {
                const educationModel = new Education(education);
                educationModel.candidateId = candidateId;
                await educationModel.save();
                candidate.education.push(educationModel);
            }
        }

        // Guardar la experiencia laboral del candidato
        if (candidateData.workExperiences) {
            for (const experience of candidateData.workExperiences) {
                const experienceModel = new WorkExperience(experience);
                experienceModel.candidateId = candidateId;
                await experienceModel.save();
                candidate.workExperience.push(experienceModel);
            }
        }

        // Guardar los archivos de CV
        if (candidateData.cv && Object.keys(candidateData.cv).length > 0) {
            const resumeModel = new Resume(candidateData.cv);
            resumeModel.candidateId = candidateId;
            await resumeModel.save();
            candidate.resumes.push(resumeModel);
        }
        return savedCandidate;
    } catch (error: any) {
        if (error.code === 'P2002') {
            // Unique constraint failed on the fields: (`email`)
            throw new Error('The email already exists in the database');
        } else {
            throw error;
        }
    }
};
```

**Características DDD aplicadas:**
- **Casos de uso**: Cada función representa un caso de uso específico del negocio
- **Orquestación**: Coordina múltiples entidades del dominio para completar una operación
- **Validación**: Aplica reglas de negocio antes de persistir

### Capa de Presentación (Presentation Layer)

La capa de presentación maneja las interacciones HTTP y delega la lógica de negocio a la capa de aplicación.

**Ejemplo: Controlador**

```4:16:backend/src/presentation/controllers/candidateController.ts
export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};
```

**Características DDD aplicadas:**
- **Separación de responsabilidades**: Los controladores solo manejan HTTP, no lógica de negocio
- **Manejo de errores**: Convierte excepciones de dominio en respuestas HTTP apropiadas

---

## Principios SOLID

El proyecto aplica los principios SOLID para crear código mantenible, extensible y robusto.

### Single Responsibility Principle (SRP)

Cada clase tiene una única razón para cambiar. Las responsabilidades están claramente separadas.

**Ejemplo: Separación de Validación**

La validación está separada en su propio módulo:

```1:107:backend/src/application/validator.ts
const NAME_REGEX = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]+$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^(6|7|9)\d{8}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

//Length validations according to the database schema

const validateName = (name: string) => {
    if (!name || name.length < 2 || name.length > 100 || !NAME_REGEX.test(name)) {
        throw new Error('Invalid name');
    }
};

const validateEmail = (email: string) => {
    if (!email || !EMAIL_REGEX.test(email)) {
        throw new Error('Invalid email');
    }
};

const validatePhone = (phone: string) => {
    if (phone && !PHONE_REGEX.test(phone)) {
        throw new Error('Invalid phone');
    }
};

const validateDate = (date: string) => {
    if (!date || !DATE_REGEX.test(date)) {
        throw new Error('Invalid date');
    }
};

const validateAddress = (address: string) => {
    if (address && address.length > 100) {
        throw new Error('Invalid address');
    }
};

const validateEducation = (education: any) => {
    if (!education.institution || education.institution.length > 100) {
        throw new Error('Invalid institution');
    }

    if (!education.title || education.title.length > 100) {
        throw new Error('Invalid title');
    }

    validateDate(education.startDate);

    if (education.endDate && !DATE_REGEX.test(education.endDate)) {
        throw new Error('Invalid end date');
    }
};

const validateExperience = (experience: any) => {
    if (!experience.company || experience.company.length > 100) {
        throw new Error('Invalid company');
    }

    if (!experience.position || experience.position.length > 100) {
        throw new Error('Invalid position');
    }

    if (experience.description && experience.description.length > 200) {
        throw new Error('Invalid description');
    }

    validateDate(experience.startDate);

    if (experience.endDate && !DATE_REGEX.test(experience.endDate)) {
        throw new Error('Invalid end date');
    }
};

const validateCV = (cv: any) => {
    if (typeof cv !== 'object' || !cv.filePath || typeof cv.filePath !== 'string' || !cv.fileType || typeof cv.fileType !== 'string') {
        throw new Error('Invalid CV data');
    }
};

export const validateCandidateData = (data: any) => {
    if (data.id) {
        // If id is provided, we are editing an existing candidate, so fields are not mandatory
        return;
    }

    validateName(data.firstName); 
    validateName(data.lastName); 
    validateEmail(data.email);
    validatePhone(data.phone);
    validateAddress(data.address);

    if (data.educations) {
        for (const education of data.educations) {
            validateEducation(education);
        }
    }

    if (data.workExperiences) {
        for (const experience of data.workExperiences) {
            validateExperience(experience);
        }
    }

    if (data.cv && Object.keys(data.cv).length > 0) {
        validateCV(data.cv);
    }
};
```

**Beneficios:**
- El módulo de validación tiene una única responsabilidad: validar datos
- Fácil de testear y mantener
- Reutilizable en diferentes contextos

**Ejemplo: Separación de Servicios**

El servicio de carga de archivos está separado del servicio de candidatos:

```1:51:backend/src/application/services/fileUploadService.ts
import multer from 'multer';
import { Request, Response } from 'express';

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, '../uploads/');
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now();
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype === 'application/pdf' || file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        cb(null, true);
    } else {
        cb(null, false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 1024 * 1024 * 10 // 10MB
    },
    fileFilter: fileFilter
});

export const uploadFile = (req: Request, res: Response) => {
    const uploader = upload.single('file');
    uploader(req, res, function (err) {
        if (err instanceof multer.MulterError) {
            // Manejo de errores específicos de Multer
            return res.status(500).json({ error: err.message });
        } else if (err) {
            // Otros errores posibles
            return res.status(500).json({ error: err.message });
        }

        // Verificar si el archivo fue rechazado por el filtro de archivos
        if (!req.file) {
            return res.status(400).json({ error: 'Invalid file type, only PDF and DOCX are allowed!' });
        }
        // Si todo está bien, proceder a responder con la ruta del archivo y el tipo de archivo
        res.status(200).json({
            filePath: req.file.path,
            fileType: req.file.mimetype  // Aquí se añade el tipo de archivo
        });
    });
};
```

### Open/Closed Principle (OCP)

Las clases están abiertas para extensión pero cerradas para modificación. Esto se logra mediante herencia y composición.

**Ejemplo: Modelos Extensibles**

Los modelos de dominio siguen un patrón consistente que permite extensión sin modificación:

```5:47:backend/src/domain/models/Education.ts
export class Education {
    id?: number;
    institution: string;
    title: string;
    startDate: Date;
    endDate?: Date;
    candidateId?: number;

    constructor(data: any) {
        this.id = data.id;
        this.institution = data.institution;
        this.title = data.title;
        this.startDate = new Date(data.startDate);
        this.endDate = data.endDate ? new Date(data.endDate) : undefined;
        this.candidateId = data.candidateId;
    }

    async save() {
        const educationData: any = {
            institution: this.institution,
            title: this.title,
            startDate: this.startDate,
            endDate: this.endDate,
        };

        if (this.candidateId !== undefined) {
            educationData.candidateId = this.candidateId;
        }

        if (this.id) {
            // Actualizar una experiencia laboral existente
            return await prisma.education.update({
                where: { id: this.id },
                data: educationData
            });
        } else {
            // Crear una nueva experiencia laboral
            return await prisma.education.create({
                data: educationData
            });
        }
    }
}
```

Cada modelo puede extenderse con funcionalidad adicional sin modificar la estructura base.

### Liskov Substitution Principle (LSP)

Los objetos de una superclase deben poder ser reemplazados por objetos de sus subclases sin alterar el funcionamiento del programa.

**Ejemplo: Consistencia en Modelos**

Todos los modelos de dominio implementan métodos similares (`save()`, `findOne()`), lo que permite tratarlos de manera uniforme:

```20:50:backend/src/domain/models/Resume.ts
    async save(): Promise<Resume> {
        if (!this.id) {
            return await this.create();
        }
        throw new Error('No se permite la actualización de un currículum existente.');
    }

    async create(): Promise<Resume> {
        console.log(this);

        const createdResume = await prisma.resume.create({
            data: {
                candidateId: this.candidateId,
                filePath: this.filePath,
                fileType: this.fileType,
                uploadDate: this.uploadDate
            },
        });
        return new Resume(createdResume);
    }
```

```24:49:backend/src/domain/models/WorkExperience.ts
    async save() {
        const workExperienceData: any = {
            company: this.company,
            position: this.position,
            description: this.description,
            startDate: this.startDate,
            endDate: this.endDate
        };

        if (this.candidateId !== undefined) {
            workExperienceData.candidateId = this.candidateId;
        }

        if (this.id) {
            // Actualizar una experiencia laboral existente
            return await prisma.workExperience.update({
                where: { id: this.id },
                data: workExperienceData
            });
        } else {
            // Crear una nueva experiencia laboral
            return await prisma.workExperience.create({
                data: workExperienceData
            });
        }
    }
```

### Interface Segregation Principle (ISP)

Los clientes no deben depender de interfaces que no usan. Aunque en TypeScript no hay interfaces explícitas en este caso, el principio se aplica mediante la separación de responsabilidades.

**Ejemplo: Servicios Específicos**

Cada servicio expone solo las funciones necesarias:

```57:65:backend/src/application/services/candidateService.ts
export const findCandidateById = async (id: number): Promise<Candidate | null> => {
    try {
        const candidate = await Candidate.findOne(id); // Cambio aquí: pasar directamente el id
        return candidate;
    } catch (error) {
        console.error('Error al buscar el candidato:', error);
        throw new Error('Error al recuperar el candidato');
    }
};
```

Los controladores solo importan las funciones que necesitan, no todo el módulo.

### Dependency Inversion Principle (DIP)

Los módulos de alto nivel no deben depender de módulos de bajo nivel. Ambos deben depender de abstracciones.

**Ejemplo: Inversión de Dependencias en la Arquitectura**

La capa de presentación depende de la capa de aplicación, que a su vez depende de la capa de dominio:

```1:2:backend/src/presentation/controllers/candidateController.ts
import { Request, Response } from 'express';
import { addCandidate, findCandidateById } from '../../application/services/candidateService';
```

```1:2:backend/src/application/services/candidateService.ts
import { Candidate } from '../../domain/models/Candidate';
import { validateCandidateData } from '../validator';
```

Las dependencias fluyen hacia adentro, desde las capas externas hacia las internas, siguiendo el principio de inversión de dependencias.

---

## DRY (Don't Repeat Yourself)

El principio DRY se aplica para evitar duplicación de código y facilitar el mantenimiento.

### Funciones de Validación Reutilizables

Las validaciones comunes se extraen en funciones reutilizables:

```8:30:backend/src/application/validator.ts
const validateName = (name: string) => {
    if (!name || name.length < 2 || name.length > 100 || !NAME_REGEX.test(name)) {
        throw new Error('Invalid name');
    }
};

const validateEmail = (email: string) => {
    if (!email || !EMAIL_REGEX.test(email)) {
        throw new Error('Invalid email');
    }
};

const validatePhone = (phone: string) => {
    if (phone && !PHONE_REGEX.test(phone)) {
        throw new Error('Invalid phone');
    }
};

const validateDate = (date: string) => {
    if (!date || !DATE_REGEX.test(date)) {
        throw new Error('Invalid date');
    }
};
```

Estas funciones se reutilizan en múltiples contextos:

```47:51:backend/src/application/validator.ts
    validateDate(education.startDate);

    if (education.endDate && !DATE_REGEX.test(education.endDate)) {
        throw new Error('Invalid end date');
    }
```

```67:71:backend/src/application/validator.ts
    validateDate(experience.startDate);

    if (experience.endDate && !DATE_REGEX.test(experience.endDate)) {
        throw new Error('Invalid end date');
    }
```

### Patrón Consistente en Modelos

Los modelos siguen un patrón consistente que evita duplicación:

**Patrón común: Constructor + save()**

```13:22:backend/src/domain/models/WorkExperience.ts
    constructor(data: any) {
        this.id = data.id;
        this.company = data.company;
        this.position = data.position;
        this.description = data.description;
        this.startDate = new Date(data.startDate);
        this.endDate = data.endDate ? new Date(data.endDate) : undefined;
        this.candidateId = data.candidateId;
    }
```

```13:20:backend/src/domain/models/Education.ts
    constructor(data: any) {
        this.id = data.id;
        this.institution = data.institution;
        this.title = data.title;
        this.startDate = new Date(data.startDate);
        this.endDate = data.endDate ? new Date(data.endDate) : undefined;
        this.candidateId = data.candidateId;
    }
```

**Patrón común: save() con lógica de create/update**

```24:49:backend/src/domain/models/WorkExperience.ts
    async save() {
        const workExperienceData: any = {
            company: this.company,
            position: this.position,
            description: this.description,
            startDate: this.startDate,
            endDate: this.endDate
        };

        if (this.candidateId !== undefined) {
            workExperienceData.candidateId = this.candidateId;
        }

        if (this.id) {
            // Actualizar una experiencia laboral existente
            return await prisma.workExperience.update({
                where: { id: this.id },
                data: workExperienceData
            });
        } else {
            // Crear una nueva experiencia laboral
            return await prisma.workExperience.create({
                data: workExperienceData
            });
        }
    }
```

Este patrón se repite en todos los modelos, demostrando consistencia y evitando código duplicado innecesario.

### Manejo de Errores Consistente

El manejo de errores sigue un patrón consistente en los controladores:

```9:15:backend/src/presentation/controllers/candidateController.ts
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
```

```18:32:backend/src/presentation/controllers/candidateController.ts
export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
```

---

## Patrones de Diseño

El proyecto implementa varios patrones de diseño que mejoran la organización y mantenibilidad del código.

### Repository Pattern (Patrón Repositorio)

Aunque no hay una implementación explícita de repositorios, el patrón se aplica implícitamente en los modelos de dominio, que encapsulan el acceso a datos.

**Ejemplo: Métodos de Repositorio en Modelos**

```129:162:backend/src/domain/models/Candidate.ts
    static async findOne(id: number): Promise<Candidate | null> {
        const data = await prisma.candidate.findUnique({
            where: { id: id },
            include: {
                educations: true,
                workExperiences: true,
                resumes: true,
                applications: {
                    include: {
                        position: {
                            select: {
                                id: true,
                                title: true
                            }
                        },
                        interviews: {
                            select: {
                                interviewDate: true,
                                interviewStep: {
                                    select: {
                                        name: true
                                    }
                                },
                                notes: true,
                                score: true
                            }
                        }
                    }
                }
            }
        });
        if (!data) return null;
        return new Candidate(data);
    }
```

```46:52:backend/src/domain/models/Application.ts
    static async findOne(id: number): Promise<Application | null> {
        const data = await prisma.application.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Application(data);
    }
```

**Beneficios:**
- Abstrae el acceso a datos
- Facilita el cambio de implementación de persistencia
- Centraliza la lógica de consultas

### Service Layer Pattern (Patrón de Capa de Servicio)

Los servicios orquestan las operaciones de negocio y coordinan múltiples entidades.

**Ejemplo: Servicio de Candidatos**

```7:55:backend/src/application/services/candidateService.ts
export const addCandidate = async (candidateData: any) => {
    try {
        validateCandidateData(candidateData); // Validar los datos del candidato
    } catch (error: any) {
        throw new Error(error);
    }

    const candidate = new Candidate(candidateData); // Crear una instancia del modelo Candidate
    try {
        const savedCandidate = await candidate.save(); // Guardar el candidato en la base de datos
        const candidateId = savedCandidate.id; // Obtener el ID del candidato guardado

        // Guardar la educación del candidato
        if (candidateData.educations) {
            for (const education of candidateData.educations) {
                const educationModel = new Education(education);
                educationModel.candidateId = candidateId;
                await educationModel.save();
                candidate.education.push(educationModel);
            }
        }

        // Guardar la experiencia laboral del candidato
        if (candidateData.workExperiences) {
            for (const experience of candidateData.workExperiences) {
                const experienceModel = new WorkExperience(experience);
                experienceModel.candidateId = candidateId;
                await experienceModel.save();
                candidate.workExperience.push(experienceModel);
            }
        }

        // Guardar los archivos de CV
        if (candidateData.cv && Object.keys(candidateData.cv).length > 0) {
            const resumeModel = new Resume(candidateData.cv);
            resumeModel.candidateId = candidateId;
            await resumeModel.save();
            candidate.resumes.push(resumeModel);
        }
        return savedCandidate;
    } catch (error: any) {
        if (error.code === 'P2002') {
            // Unique constraint failed on the fields: (`email`)
            throw new Error('The email already exists in the database');
        } else {
            throw error;
        }
    }
};
```

**Beneficios:**
- Encapsula la lógica de casos de uso
- Coordina múltiples entidades
- Proporciona un punto único de entrada para operaciones complejas

### Controller Pattern (Patrón Controlador)

Los controladores manejan las peticiones HTTP y delegan la lógica de negocio a los servicios.

**Ejemplo: Controlador de Candidatos**

```4:32:backend/src/presentation/controllers/candidateController.ts
export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
```

**Beneficios:**
- Separa las preocupaciones HTTP de la lógica de negocio
- Facilita el testing
- Proporciona un punto único para el manejo de errores HTTP

### Factory Pattern (Patrón Fábrica)

Los constructores de los modelos actúan como fábricas que crean instancias a partir de datos.

**Ejemplo: Constructores como Fábricas**

```21:32:backend/src/domain/models/Candidate.ts
    constructor(data: any) {
        this.id = data.id;
        this.firstName = data.firstName;
        this.lastName = data.lastName;
        this.email = data.email;
        this.phone = data.phone;
        this.address = data.address;
        this.education = data.education || [];
        this.workExperience = data.workExperience || [];
        this.resumes = data.resumes || [];
        this.applications = data.applications || [];
    }
```

**Beneficios:**
- Encapsula la lógica de creación de objetos
- Proporciona valores por defecto
- Facilita la transformación de datos

### Middleware Pattern (Patrón Middleware)

Express utiliza el patrón middleware para procesar peticiones.

**Ejemplo: Middleware en index.ts**

```24:37:backend/src/index.ts
// Middleware para parsear JSON. Asegúrate de que esto esté antes de tus rutas.
app.use(express.json());

// Middleware para adjuntar prisma al objeto de solicitud
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Middleware para permitir CORS desde http://localhost:3000
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
```

**Beneficios:**
- Permite procesar peticiones en múltiples etapas
- Facilita la reutilización de lógica común
- Separa las preocupaciones de manera clara

---

## Resumen

Este proyecto demuestra la aplicación práctica de múltiples buenas prácticas de desarrollo de software:

- **DDD**: Arquitectura en capas con separación clara de responsabilidades
- **SOLID**: Principios aplicados en toda la estructura del código
- **DRY**: Reutilización de código mediante funciones y patrones consistentes
- **Patrones de Diseño**: Repository, Service Layer, Controller, Factory y Middleware

Estas prácticas contribuyen a crear un código mantenible, escalable y fácil de testear, facilitando el crecimiento y evolución del proyecto.

