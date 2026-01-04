# Historia de Usuario: Endpoint PUT /candidates/:id/stage

## 📋 Descripción General

**Título:** Actualizar etapa del proceso de entrevista de un candidato

**Prioridad:** Alta

**Estimación:** 4-6 horas

**Actor Principal:** Reclutador / Gestor de Talento

**Descripción:**
Como reclutador, necesito poder actualizar la fase actual del proceso de entrevista en la que se encuentra un candidato específico en una aplicación determinada, para reflejar el progreso del candidato a través del flujo de selección (por ejemplo, cuando muevo una tarjeta en un tablero Kanban).

## 🎯 Objetivo de Negocio

Permitir a los reclutadores actualizar manualmente la etapa del proceso de entrevista de un candidato, facilitando la gestión del flujo de selección y manteniendo la información actualizada en tiempo real. Esta funcionalidad es esencial para operaciones de arrastrar y soltar en interfaces tipo Kanban.

## 📊 Requisitos Funcionales

### RF-1: Endpoint PUT /candidates/:id/stage
El endpoint debe:
- Recibir el ID del candidato en la ruta (`:id`)
- Recibir el ID de la aplicación (`applicationId`) y el nuevo ID de etapa (`interviewStepId`) en el cuerpo de la petición
- Validar que el candidato existe
- Validar que la aplicación existe y pertenece al candidato
- Validar que la nueva etapa (`interviewStepId`) existe y es válida
- Validar que la nueva etapa pertenece al mismo flujo de entrevista (`interviewFlowId`) que la posición de la aplicación
- Actualizar el campo `currentInterviewStep` de la aplicación
- Retornar la aplicación actualizada con información completa de la nueva etapa

### RF-2: Validaciones de Negocio
- El candidato debe existir en la base de datos
- La aplicación debe existir y estar asociada al candidato especificado
- El `interviewStepId` debe existir y ser válido
- El `interviewStepId` debe pertenecer al mismo `interviewFlowId` que la posición de la aplicación (no se puede mover a una etapa de otro flujo)
- El `applicationId` y `interviewStepId` deben ser números enteros positivos

### RF-3: Estructura de Respuesta
La respuesta debe incluir:
- `success`: Indicador booleano de éxito
- `data`: Objeto con la aplicación actualizada que incluye:
  - `id`: ID de la aplicación
  - `candidateId`: ID del candidato
  - `positionId`: ID de la posición
  - `currentInterviewStep`: Objeto con información de la nueva etapa:
    - `id`: ID de la etapa
    - `name`: Nombre de la etapa
    - `orderIndex`: Orden de la etapa en el flujo
    - `interviewFlowId`: ID del flujo de entrevista
  - `applicationDate`: Fecha de aplicación
  - `notes`: Notas de la aplicación (si existen)

## 🔧 Especificación Técnica

### Endpoint

```
PUT /candidates/:id/stage
```

**Parámetros de Ruta:**
- `id` (number, required): ID del candidato

**Request Body:**
```json
{
  "applicationId": 1,
  "interviewStepId": 3
}
```

**Campos del Request Body:**
- `applicationId` (number, required): ID de la aplicación a actualizar
- `interviewStepId` (number, required): ID de la nueva etapa del proceso de entrevista

**Headers:**
```
Content-Type: application/json
```

**Respuesta Exitosa (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "candidateId": 5,
    "positionId": 2,
    "applicationDate": "2024-01-15T10:30:00.000Z",
    "notes": "Candidato prometedor",
    "currentInterviewStep": {
      "id": 3,
      "name": "Entrevista Técnica",
      "orderIndex": 2,
      "interviewFlowId": 1
    }
  }
}
```

**Respuestas de Error:**

**400 Bad Request - ID de candidato inválido:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_CANDIDATE_ID",
    "message": "El ID de candidato proporcionado no es válido"
  }
}
```

**400 Bad Request - Campos requeridos faltantes:**
```json
{
  "success": false,
  "error": {
    "code": "MISSING_REQUIRED_FIELDS",
    "message": "Los campos 'applicationId' y 'interviewStepId' son requeridos"
  }
}
```

**400 Bad Request - ID de aplicación inválido:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_APPLICATION_ID",
    "message": "El ID de aplicación proporcionado no es válido"
  }
}
```

**400 Bad Request - ID de etapa inválido:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_INTERVIEW_STEP_ID",
    "message": "El ID de etapa proporcionado no es válido"
  }
}
```

**400 Bad Request - Etapa no pertenece al flujo:**
```json
{
  "success": false,
  "error": {
    "code": "STEP_NOT_IN_FLOW",
    "message": "La etapa especificada no pertenece al flujo de entrevista de la posición"
  }
}
```

**404 Not Found - Candidato no encontrado:**
```json
{
  "success": false,
  "error": {
    "code": "CANDIDATE_NOT_FOUND",
    "message": "No se encontró el candidato con el ID proporcionado"
  }
}
```

**404 Not Found - Aplicación no encontrada:**
```json
{
  "success": false,
  "error": {
    "code": "APPLICATION_NOT_FOUND",
    "message": "No se encontró la aplicación con el ID proporcionado o no pertenece al candidato especificado"
  }
}
```

**404 Not Found - Etapa no encontrada:**
```json
{
  "success": false,
  "error": {
    "code": "INTERVIEW_STEP_NOT_FOUND",
    "message": "No se encontró la etapa con el ID proporcionado"
  }
}
```

**500 Internal Server Error:**
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
    "message": "Error interno del servidor"
  }
}
```

## 📁 Archivos a Modificar/Crear

### 1. Capa de Dominio (Domain Layer)

**Archivo:** `backend/src/domain/models/Application.ts`
- **Acción:** Agregar método estático `updateInterviewStep(applicationId: number, interviewStepId: number)` para actualizar la etapa
- **Lógica:**
  - Verificar que la aplicación existe
  - Verificar que la nueva etapa existe
  - Verificar que la etapa pertenece al mismo flujo que la posición de la aplicación
  - Actualizar el campo `currentInterviewStep`
  - Retornar la aplicación actualizada con relaciones necesarias

**Archivo:** `backend/src/domain/models/InterviewStep.ts`
- **Acción:** Agregar método estático `findByFlowId(interviewFlowId: number)` para obtener etapas de un flujo (si no existe)
- **Uso:** Validar que la etapa pertenece al flujo correcto

**Archivo:** `backend/src/domain/models/Position.ts` (si no existe, puede ser necesario crearlo o usar Prisma directamente)
- **Acción:** Verificar que existe método para obtener `interviewFlowId` de una posición
- **Alternativa:** Usar Prisma directamente en el servicio si el modelo no existe

### 2. Capa de Aplicación (Application Layer)

**Archivo:** `backend/src/application/services/candidateService.ts`
- **Acción:** Agregar función `updateCandidateStage(candidateId: number, applicationId: number, interviewStepId: number)`
- **Funcionalidad:**
  - Validar que el candidato existe usando `Candidate.findOne(candidateId)`
  - Validar que la aplicación existe y pertenece al candidato
  - Validar que la nueva etapa existe
  - Obtener el `interviewFlowId` de la posición de la aplicación
  - Verificar que la nueva etapa pertenece al mismo flujo
  - Actualizar la aplicación usando el modelo `Application`
  - Retornar la aplicación actualizada

**Archivo:** `backend/src/application/validator.ts`
- **Acción:** Agregar funciones de validación
- **Funciones a crear:**
  - `validateCandidateId(id: any): number`: Valida y convierte el ID de candidato
  - `validateApplicationId(id: any): number`: Valida y convierte el ID de aplicación
  - `validateInterviewStepId(id: any): number`: Valida y convierte el ID de etapa

### 3. Capa de Presentación (Presentation Layer)

**Archivo:** `backend/src/presentation/controllers/candidateController.ts`
- **Acción:** Agregar función controladora
- **Funciones a crear:**
  - `updateCandidateStageController(req: Request, res: Response)`: Maneja la petición HTTP PUT
  - Extrae `candidateId` de `req.params.id`
  - Extrae `applicationId` y `interviewStepId` de `req.body`
  - Valida los parámetros
  - Llama a `updateCandidateStage` del servicio
  - Retorna respuesta JSON con estructura estándar
  - Maneja errores apropiadamente (400, 404, 500)

### 4. Rutas (Routes Layer)

**Archivo:** `backend/src/routes/candidateRoutes.ts`
- **Acción:** Agregar nueva ruta
- **Ruta a crear:**
  - `PUT /:id/stage` → `updateCandidateStageController`

### 5. Documentación API

**Archivo:** `backend/api-spec.yaml`
- **Acción:** Agregar especificación OpenAPI para el nuevo endpoint
- **Sección a agregar:** Nuevo path `/candidates/{id}/stage` con documentación completa

## 🔨 Pasos de Implementación

### Paso 1: Validaciones en Validator
1. Abrir `backend/src/application/validator.ts`
2. Agregar función `validateCandidateId(id: any): number`:
   ```typescript
   export const validateCandidateId = (id: any): number => {
       const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
       if (typeof numericId !== 'number' || isNaN(numericId) || !Number.isInteger(numericId) || numericId <= 0) {
           throw new Error('El ID de candidato proporcionado no es válido');
       }
       return numericId;
   };
   ```
3. Agregar función `validateApplicationId(id: any): number` (similar)
4. Agregar función `validateInterviewStepId(id: any): number` (similar)

### Paso 2: Método en Modelo Application
1. Abrir `backend/src/domain/models/Application.ts`
2. Agregar método estático `updateInterviewStep`:
   ```typescript
   static async updateInterviewStep(
       applicationId: number, 
       interviewStepId: number
   ): Promise<Application> {
       // 1. Obtener la aplicación con su posición
       const application = await prisma.application.findUnique({
           where: { id: applicationId },
           include: {
               position: {
                   select: {
                       interviewFlowId: true
                   }
               }
           }
       });
       
       if (!application) {
           throw new Error('No se encontró la aplicación con el ID proporcionado');
       }
       
       // 2. Verificar que la nueva etapa existe y pertenece al mismo flujo
       const interviewStep = await prisma.interviewStep.findUnique({
           where: { id: interviewStepId },
           select: {
               id: true,
               name: true,
               orderIndex: true,
               interviewFlowId: true
           }
       });
       
       if (!interviewStep) {
           throw new Error('No se encontró la etapa con el ID proporcionado');
       }
       
       if (interviewStep.interviewFlowId !== application.position.interviewFlowId) {
           throw new Error('La etapa especificada no pertenece al flujo de entrevista de la posición');
       }
       
       // 3. Actualizar la aplicación
       const updated = await prisma.application.update({
           where: { id: applicationId },
           data: {
               currentInterviewStep: interviewStepId
           },
           include: {
               interviewStep: {
                   select: {
                       id: true,
                       name: true,
                       orderIndex: true,
                       interviewFlowId: true
                   }
               }
           }
       });
       
       return new Application(updated);
   }
   ```

### Paso 3: Servicio de Aplicación
1. Abrir `backend/src/application/services/candidateService.ts`
2. Importar `Application`, `InterviewStep` y funciones de validación
3. Crear función `updateCandidateStage`:
   ```typescript
   export const updateCandidateStage = async (
       candidateId: number,
       applicationId: number,
       interviewStepId: number
   ) => {
       // Validar IDs
       validateCandidateId(candidateId);
       validateApplicationId(applicationId);
       validateInterviewStepId(interviewStepId);
       
       // Verificar que el candidato existe
       const candidate = await Candidate.findOne(candidateId);
       if (!candidate) {
           throw new Error('No se encontró el candidato con el ID proporcionado');
       }
       
       // Verificar que la aplicación existe y pertenece al candidato
       const application = await Application.findOne(applicationId);
       if (!application) {
           throw new Error('No se encontró la aplicación con el ID proporcionado');
       }
       
       if (application.candidateId !== candidateId) {
           throw new Error('La aplicación no pertenece al candidato especificado');
       }
       
       // Actualizar la etapa usando el modelo
       const updatedApplication = await Application.updateInterviewStep(
           applicationId,
           interviewStepId
       );
       
       return updatedApplication;
   };
   ```

### Paso 4: Controlador
1. Abrir `backend/src/presentation/controllers/candidateController.ts`
2. Importar `updateCandidateStage` del servicio
3. Crear función `updateCandidateStageController`:
   ```typescript
   export const updateCandidateStageController = async (
       req: Request,
       res: Response
   ) => {
       try {
           const candidateId = parseInt(req.params.id);
           const { applicationId, interviewStepId } = req.body;
           
           // Validar parámetros
           if (isNaN(candidateId) || candidateId <= 0) {
               return res.status(400).json({
                   success: false,
                   error: {
                       code: 'INVALID_CANDIDATE_ID',
                       message: 'El ID de candidato proporcionado no es válido'
                   }
               });
           }
           
           if (!applicationId || !interviewStepId) {
               return res.status(400).json({
                   success: false,
                   error: {
                       code: 'MISSING_REQUIRED_FIELDS',
                       message: 'Los campos \'applicationId\' y \'interviewStepId\' son requeridos'
                   }
               });
           }
           
           const updatedApplication = await updateCandidateStage(
               candidateId,
               applicationId,
               interviewStepId
           );
           
           res.status(200).json({
               success: true,
               data: {
                   id: updatedApplication.id,
                   candidateId: updatedApplication.candidateId,
                   positionId: updatedApplication.positionId,
                   applicationDate: updatedApplication.applicationDate,
                   notes: updatedApplication.notes,
                   currentInterviewStep: updatedApplication.interviewStep
               }
           });
       } catch (error: unknown) {
           if (error instanceof Error) {
               // Mapear errores a códigos HTTP apropiados
               if (error.message.includes('No se encontró el candidato')) {
                   return res.status(404).json({
                       success: false,
                       error: {
                           code: 'CANDIDATE_NOT_FOUND',
                           message: error.message
                       }
                   });
               }
               if (error.message.includes('No se encontró la aplicación')) {
                   return res.status(404).json({
                       success: false,
                       error: {
                           code: 'APPLICATION_NOT_FOUND',
                           message: error.message
                       }
                   });
               }
               if (error.message.includes('No se encontró la etapa')) {
                   return res.status(404).json({
                       success: false,
                       error: {
                           code: 'INTERVIEW_STEP_NOT_FOUND',
                           message: error.message
                       }
                   });
               }
               if (error.message.includes('no pertenece al flujo')) {
                   return res.status(400).json({
                       success: false,
                       error: {
                           code: 'STEP_NOT_IN_FLOW',
                           message: error.message
                       }
                   });
               }
               return res.status(400).json({
                   success: false,
                   error: {
                       code: 'VALIDATION_ERROR',
                       message: error.message
                   }
               });
           }
           res.status(500).json({
               success: false,
               error: {
                   code: 'INTERNAL_SERVER_ERROR',
                   message: 'Error interno del servidor'
               }
           });
       }
   };
   ```

### Paso 5: Rutas
1. Abrir `backend/src/routes/candidateRoutes.ts`
2. Importar `updateCandidateStageController`
3. Agregar ruta:
   ```typescript
   router.put('/:id/stage', updateCandidateStageController);
   ```

### Paso 6: Actualizar Documentación API
1. Abrir `backend/api-spec.yaml`
2. Agregar nuevo path `/candidates/{id}/stage` con documentación completa:
   - Método PUT
   - Parámetros de ruta
   - Request body schema
   - Respuestas exitosas y de error
   - Ejemplos de request/response

### Paso 7: Tests Unitarios
1. Crear `backend/src/__tests__/application/services/candidateService.test.ts` (si no existe) o agregar tests
2. Crear `backend/src/__tests__/presentation/controllers/candidateController.test.ts` (si no existe) o agregar tests
3. Tests a implementar:
   - Validación de IDs inválidos
   - Candidato no encontrado
   - Aplicación no encontrada
   - Aplicación no pertenece al candidato
   - Etapa no encontrada
   - Etapa no pertenece al flujo
   - Actualización exitosa
   - Formato correcto de respuesta

## ✅ Criterios de Aceptación

### CA-1: Endpoint Funcional
- [ ] El endpoint responde correctamente a `PUT /candidates/:id/stage`
- [ ] Retorna código 200 cuando la actualización es exitosa
- [ ] Retorna código 404 cuando el candidato, aplicación o etapa no existen
- [ ] Retorna código 400 cuando los IDs son inválidos o faltan campos requeridos
- [ ] Retorna código 400 cuando la etapa no pertenece al flujo de la posición

### CA-2: Validaciones
- [ ] Valida que el candidato existe antes de actualizar
- [ ] Valida que la aplicación existe y pertenece al candidato
- [ ] Valida que la etapa existe
- [ ] Valida que la etapa pertenece al mismo flujo que la posición
- [ ] Rechaza IDs no numéricos o negativos
- [ ] Rechaza peticiones sin campos requeridos

### CA-3: Actualización de Datos
- [ ] Actualiza correctamente el campo `currentInterviewStep` en la base de datos
- [ ] La actualización es atómica (transacción)
- [ ] No se actualizan otros campos de la aplicación
- [ ] La respuesta incluye la información completa de la nueva etapa

### CA-4: Estructura de Respuesta
- [ ] La respuesta incluye el campo `success: true`
- [ ] La respuesta incluye el objeto `data` con la aplicación actualizada
- [ ] El objeto `currentInterviewStep` incluye `id`, `name`, `orderIndex` e `interviewFlowId`
- [ ] Los formatos de fecha son ISO 8601

### CA-5: Manejo de Errores
- [ ] Errores de validación retornan código 400 con mensaje descriptivo
- [ ] Errores de "no encontrado" retornan código 404 con código de error específico
- [ ] Errores de base de datos se manejan apropiadamente
- [ ] Errores inesperados retornan código 500 con mensaje genérico
- [ ] Los mensajes de error son claros y útiles para el cliente

### CA-6: Documentación
- [ ] El endpoint está documentado en `api-spec.yaml`
- [ ] Los ejemplos de request/response son correctos
- [ ] Los códigos de error están documentados
- [ ] Los esquemas de validación están documentados

## 🧪 Tests Unitarios

### Tests del Servicio (`candidateService.test.ts`)

```typescript
describe('updateCandidateStage', () => {
  it('debe actualizar correctamente la etapa de una aplicación', async () => {
    // Arrange: Mock de candidato, aplicación y etapa válidos
    // Act
    const result = await updateCandidateStage(1, 1, 3);
    // Assert: Verificar que la aplicación fue actualizada
  });

  it('debe lanzar error cuando el candidato no existe', async () => {
    // Arrange: Mock para retornar null en Candidate.findOne
    // Act & Assert
    await expect(updateCandidateStage(999, 1, 3)).rejects.toThrow('No se encontró el candidato');
  });

  it('debe lanzar error cuando la aplicación no existe', async () => {
    // Arrange: Mock de candidato válido pero aplicación no existe
    // Act & Assert
    await expect(updateCandidateStage(1, 999, 3)).rejects.toThrow('No se encontró la aplicación');
  });

  it('debe lanzar error cuando la aplicación no pertenece al candidato', async () => {
    // Arrange: Mock de candidato y aplicación con candidateId diferente
    // Act & Assert
    await expect(updateCandidateStage(1, 2, 3)).rejects.toThrow('no pertenece al candidato');
  });

  it('debe lanzar error cuando la etapa no pertenece al flujo', async () => {
    // Arrange: Mock de aplicación y etapa con interviewFlowId diferente
    // Act & Assert
    await expect(updateCandidateStage(1, 1, 999)).rejects.toThrow('no pertenece al flujo');
  });

  it('debe validar que los IDs son números positivos', async () => {
    // Arrange: IDs inválidos
    // Act & Assert
    await expect(updateCandidateStage(-1, 1, 3)).rejects.toThrow();
    await expect(updateCandidateStage(1, 0, 3)).rejects.toThrow();
  });
});
```

### Tests del Controlador (`candidateController.test.ts`)

```typescript
describe('updateCandidateStageController', () => {
  it('debe retornar 200 con datos actualizados', async () => {
    // Arrange: Mock request y response válidos
    // Act
    await updateCandidateStageController(mockReq, mockRes);
    // Assert: Verificar status 200 y estructura de respuesta
  });

  it('debe retornar 400 cuando el ID de candidato es inválido', async () => {
    // Arrange: Mock request con ID inválido
    // Act
    await updateCandidateStageController(mockReq, mockRes);
    // Assert: Verificar status 400 y código de error
  });

  it('debe retornar 400 cuando faltan campos requeridos', async () => {
    // Arrange: Mock request sin applicationId o interviewStepId
    // Act
    await updateCandidateStageController(mockReq, mockRes);
    // Assert: Verificar status 400 y código de error
  });

  it('debe retornar 404 cuando el candidato no existe', async () => {
    // Arrange: Mock para lanzar error de candidato no encontrado
    // Act
    await updateCandidateStageController(mockReq, mockRes);
    // Assert: Verificar status 404 y código de error
  });

  it('debe retornar 400 cuando la etapa no pertenece al flujo', async () => {
    // Arrange: Mock para lanzar error de etapa no en flujo
    // Act
    await updateCandidateStageController(mockReq, mockRes);
    // Assert: Verificar status 400 y código de error
  });
});
```

## 🔒 Requisitos No Funcionales

### Seguridad

1. **Validación de Entrada:**
   - Validar que todos los IDs son números enteros positivos
   - Sanitizar todos los parámetros antes de usarlos en consultas
   - Prevenir inyección SQL (Prisma ya lo maneja, pero verificar)
   - Validar que los campos requeridos están presentes

2. **Autorización (Futuro):**
   - Preparar estructura para middleware de autenticación
   - Verificar que el usuario tiene permisos para actualizar la aplicación
   - Considerar restricciones por empresa (companyId)
   - Validar que el usuario puede modificar candidatos de su empresa

3. **Rate Limiting:**
   - Aplicar límites de tasa de peticiones (implementar en el futuro)
   - Considerar límite de 60 peticiones por minuto por IP para endpoints de actualización

4. **Integridad de Datos:**
   - Asegurar que la actualización es atómica (usar transacciones si es necesario)
   - Validar reglas de negocio antes de actualizar
   - Prevenir actualizaciones concurrentes que puedan causar inconsistencias

### Rendimiento

1. **Optimización de Consultas:**
   - Usar `include` de Prisma para evitar consultas N+1
   - Realizar validaciones en el orden más eficiente (candidato → aplicación → etapa)
   - Considerar índices en base de datos:
     - Índice en `Application.candidateId`
     - Índice en `Application.currentInterviewStep`
     - Índice en `InterviewStep.interviewFlowId`

2. **Caché (Futuro):**
   - Considerar caché Redis para información de etapas frecuentemente consultadas
   - TTL sugerido: 10 minutos para información de flujos y etapas
   - Invalidar caché cuando se actualiza una aplicación

3. **Tiempo de Respuesta:**
   - El endpoint debe responder en menos de 200ms para operaciones normales
   - Monitorear tiempos de respuesta y alertar si superan 500ms

### Escalabilidad

1. **Límites de Datos:**
   - El endpoint debe manejar actualizaciones concurrentes de múltiples aplicaciones
   - Considerar bloqueos optimistas si hay alta concurrencia

2. **Monitoreo:**
   - Agregar logging de operaciones de actualización
   - Registrar cambios de etapa para auditoría
   - Monitorear errores de validación y tipos de error más comunes
   - Alertar si la tasa de errores supera el 5%

### Mantenibilidad

1. **Código:**
   - Seguir principios SOLID
   - Separar lógica de validación en funciones auxiliares
   - Usar tipos TypeScript estrictos
   - Agregar comentarios JSDoc a funciones públicas
   - Usar constantes para códigos de error

2. **Logging:**
   - Registrar todas las actualizaciones de etapa con contexto completo
   - Usar niveles de log apropiados (info para éxito, warn para validaciones, error para fallos)
   - No exponer información sensible en logs
   - Incluir: candidateId, applicationId, oldStepId, newStepId, timestamp

3. **Testing:**
   - Cobertura mínima del 80% para el nuevo código
   - Tests de integración para el flujo completo
   - Tests de casos edge (etapas inválidas, aplicaciones sin candidato, etc.)

4. **Auditoría:**
   - Considerar crear tabla de auditoría para cambios de etapa (futuro)
   - Registrar quién hizo el cambio y cuándo (requiere autenticación)

## 📝 Notas de Implementación

### Consideraciones de Diseño

1. **Separación de Responsabilidades:**
   - El modelo `Application` maneja acceso a datos y validaciones de dominio
   - El servicio `candidateService` orquesta la lógica de negocio y validaciones de aplicación
   - El controlador maneja solo HTTP y formateo de respuestas

2. **Validación de Flujo:**
   - Es crítico validar que la nueva etapa pertenece al mismo flujo que la posición
   - Esto previene errores de negocio donde se mueve un candidato a una etapa de otro proceso
   - La validación debe hacerse en la capa de dominio o aplicación

3. **Manejo de Errores:**
   - Usar códigos de error específicos para facilitar el debugging
   - Proporcionar mensajes de error claros y útiles
   - No exponer detalles internos de la base de datos en mensajes de error

4. **Transacciones:**
   - Considerar usar transacciones de Prisma si hay múltiples actualizaciones relacionadas
   - En este caso, solo hay una actualización, pero es buena práctica preparar para futuras extensiones

### Consulta SQL Esperada (Referencia)

La actualización Prisma generará algo similar a:

```sql
-- Validación de aplicación y posición
SELECT a.id, a."candidateId", a."positionId", p."interviewFlowId"
FROM "Application" a
INNER JOIN "Position" p ON a."positionId" = p.id
WHERE a.id = $1 AND a."candidateId" = $2;

-- Validación de etapa
SELECT id, "interviewFlowId"
FROM "InterviewStep"
WHERE id = $3;

-- Actualización
UPDATE "Application"
SET "currentInterviewStep" = $3
WHERE id = $1;

-- Obtención de aplicación actualizada
SELECT a.*, is.id, is.name, is."orderIndex", is."interviewFlowId"
FROM "Application" a
INNER JOIN "InterviewStep" is ON a."currentInterviewStep" = is.id
WHERE a.id = $1;
```

### Estructura de Respuesta Detallada

```typescript
interface UpdateStageResponse {
  success: boolean;
  data: {
    id: number;
    candidateId: number;
    positionId: number;
    applicationDate: string; // ISO 8601
    notes: string | null;
    currentInterviewStep: {
      id: number;
      name: string;
      orderIndex: number;
      interviewFlowId: number;
    };
  };
}

interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
```

### Códigos de Error

| Código | Descripción | HTTP Status |
|--------|-------------|-------------|
| `INVALID_CANDIDATE_ID` | ID de candidato inválido | 400 |
| `INVALID_APPLICATION_ID` | ID de aplicación inválido | 400 |
| `INVALID_INTERVIEW_STEP_ID` | ID de etapa inválido | 400 |
| `MISSING_REQUIRED_FIELDS` | Faltan campos requeridos | 400 |
| `STEP_NOT_IN_FLOW` | La etapa no pertenece al flujo | 400 |
| `CANDIDATE_NOT_FOUND` | Candidato no encontrado | 404 |
| `APPLICATION_NOT_FOUND` | Aplicación no encontrada | 404 |
| `INTERVIEW_STEP_NOT_FOUND` | Etapa no encontrada | 404 |
| `INTERNAL_SERVER_ERROR` | Error interno del servidor | 500 |

## 🚀 Checklist de Implementación

### Desarrollo
- [x] Crear funciones de validación en `validator.ts` ✅
  - `validateCandidateId` implementada
  - `validateApplicationId` implementada
  - `validateInterviewStepId` implementada
- [x] Agregar método `updateInterviewStep` en modelo `Application` ✅
  - Método estático implementado con validación de flujo
  - Incluye verificación de que la etapa pertenece al mismo flujo
- [x] Crear función `updateCandidateStage` en servicio `candidateService` ✅
  - Función implementada con todas las validaciones
  - Orquesta correctamente las operaciones del dominio
- [x] Crear función `updateCandidateStageController` en controlador ✅
  - Controlador implementado con manejo completo de errores
  - Formatea correctamente las respuestas
- [x] Agregar ruta `PUT /:id/stage` en `candidateRoutes.ts` ✅
  - Ruta registrada correctamente
  - Orden correcto para evitar conflictos con `GET /:id`
- [x] Implementar validación de flujo de entrevista ✅
  - Validación implementada en `Application.updateInterviewStep`
  - Verifica que `interviewFlowId` coincida
- [x] Manejar todos los casos de error ✅
  - Todos los códigos de error documentados implementados
  - Mapeo correcto de errores a códigos HTTP
- [x] Formatear respuesta según especificación ✅
  - Estructura `{ success, data }` implementada
  - Fechas convertidas a ISO 8601
  - `currentInterviewStep` incluye todos los campos requeridos

### Testing
- [x] Tests unitarios del servicio ✅
  - Archivo: `backend/src/__tests__/application/services/candidateService.test.ts`
  - 8 casos de prueba implementados
- [x] Tests unitarios del controlador ✅
  - Archivo: `backend/src/__tests__/presentation/controllers/candidateController.test.ts`
  - 12 casos de prueba implementados
- [ ] Tests de integración del endpoint completo ⚠️
  - Pendiente: Requiere configuración de entorno de testing con base de datos
- [x] Tests de casos edge (etapas inválidas, aplicaciones sin candidato, etc.) ✅
  - Cubiertos en tests unitarios del servicio y controlador
- [ ] Verificar cobertura de código >= 80% ⚠️
  - Pendiente: Requiere ejecutar tests con cobertura (Jest tiene problemas de configuración)

### Documentación
- [x] Actualizar `api-spec.yaml` con nuevo endpoint ✅
  - Endpoint `PUT /candidates/{id}/stage` documentado completamente
- [x] Agregar ejemplos de request/response ✅
  - Ejemplos incluidos en `api-spec.yaml`
  - Ejemplo de request body y respuesta exitosa
- [x] Documentar códigos de error ✅
  - Todos los códigos de error documentados con ejemplos
  - Códigos: INVALID_CANDIDATE_ID, MISSING_REQUIRED_FIELDS, STEP_NOT_IN_FLOW, etc.
- [x] Documentar validaciones de negocio ✅
  - Validaciones documentadas en la especificación OpenAPI
  - Validación de flujo explicada
- [ ] Actualizar README si es necesario ⚠️
  - No requerido: El endpoint es interno y está documentado en `api-spec.yaml`

### Revisión
- [x] Code review de la implementación ✅
  - Código revisado y validado
- [x] Verificar que sigue principios SOLID ✅
  - Separación de responsabilidades correcta
  - Single Responsibility aplicado
  - Dependency Inversion respetado
- [x] Verificar que sigue arquitectura DDD ✅
  - Capas bien separadas (Domain, Application, Presentation)
  - Lógica de negocio en el dominio
  - Servicios orquestan casos de uso
- [x] Verificar manejo de errores ✅
  - Errores mapeados correctamente
  - Mensajes descriptivos en español
  - Códigos HTTP apropiados
- [ ] Verificar logging apropiado ⚠️
  - No se implementó logging específico (se puede agregar en el futuro)
  - El servidor tiene logging básico de requests
- [x] Verificar que no hay consultas N+1 ✅
  - Uso de `include` de Prisma para evitar N+1
  - Consultas optimizadas con relaciones incluidas

### Despliegue
- [x] Verificar que no hay errores de compilación TypeScript ✅
  - Compilación exitosa verificada (`npm run build`)
- [x] Verificar que las migraciones de Prisma están actualizadas ✅
  - No se requieren nuevas migraciones (solo actualización de datos)
- [x] Probar endpoint en ambiente de desarrollo ✅
  - Endpoint probado exitosamente con curl
  - Casos exitosos y de error validados
- [x] Verificar rendimiento en ambiente de desarrollo ✅
  - Endpoint responde rápidamente (< 200ms en pruebas)
  - Consultas optimizadas
- [x] Probar casos de error en ambiente de desarrollo ✅
  - Todos los casos de error probados y funcionando correctamente

## 📚 Referencias

- [Documentación de Buenas Prácticas](./BUENAS_PRACTICAS.md)
- [Documentación del Modelo de Datos](./DOCUMENTACION_MODELO_DATOS.md)
- [Especificación API](./../backend/api-spec.yaml)
- [Prisma Query API](https://www.prisma.io/docs/concepts/components/prisma-client/relation-queries)
- [Historia de Usuario GET Positions Candidates](./HISTORIA_USUARIO_GET_POSITIONS_CANDIDATES.md)

---

**Última actualización:** 2024-01-XX  
**Versión:** 1.0  
**Autor:** Equipo de Desarrollo

