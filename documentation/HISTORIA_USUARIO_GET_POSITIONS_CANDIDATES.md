# Historia de Usuario: Endpoint GET /positions/:id/candidates

## 📋 Descripción General

**Título:** Obtener lista de candidatos en proceso para una posición (Vista Kanban)

**Prioridad:** Alta

**Estimación:** 5-8 horas

**Actor Principal:** Reclutador / Gestor de Talento

**Descripción:**
Como reclutador, necesito visualizar todos los candidatos que están en proceso de selección para una posición específica en una interfaz tipo Kanban, para poder gestionar eficientemente el flujo de candidatos a través de las diferentes fases del proceso de entrevistas.

## 🎯 Objetivo de Negocio

Proporcionar una vista consolidada de todos los candidatos activos en el proceso de selección de una posición, incluyendo información esencial para la toma de decisiones: nombre completo, fase actual del proceso y puntuación media obtenida en las entrevistas realizadas.

## 📊 Requisitos Funcionales

### RF-1: Endpoint GET /positions/:id/candidates
El endpoint debe:
- Recuperar todas las aplicaciones (`Application`) asociadas a una posición específica (`positionId`)
- Filtrar solo las aplicaciones que están "en proceso" (no rechazadas ni finalizadas)
- Incluir información del candidato asociado
- Calcular la puntuación media de todas las entrevistas realizadas para cada aplicación
- Incluir información del paso actual del proceso de entrevista

### RF-2: Estructura de Respuesta
La respuesta debe incluir para cada candidato:
- `applicationId`: ID de la aplicación
- `candidateId`: ID del candidato
- `fullName`: Nombre completo del candidato (concatenación de `firstName` y `lastName`)
- `email`: Email del candidato
- `currentInterviewStep`: Objeto con información del paso actual:
  - `id`: ID del paso
  - `name`: Nombre del paso
  - `orderIndex`: Orden del paso en el flujo
- `averageScore`: Puntuación media calculada de todas las entrevistas con `score` no nulo
- `totalInterviews`: Número total de entrevistas realizadas
- `applicationDate`: Fecha de aplicación
- `lastInterviewDate`: Fecha de la última entrevista realizada (opcional, puede ser null)

### RF-3: Manejo de Casos Especiales
- Si una aplicación no tiene entrevistas, `averageScore` debe ser `null` y `totalInterviews` debe ser `0`
- Si una entrevista no tiene `score`, no debe incluirse en el cálculo de la media
- Si la posición no existe, debe retornar 404
- Si la posición no tiene aplicaciones, debe retornar un array vacío `[]`

## 🔧 Especificación Técnica

### Endpoint

```
GET /positions/:id/candidates
```

**Parámetros de Ruta:**
- `id` (number, required): ID de la posición

**Query Parameters (opcionales para futuras mejoras):**
- `status` (string, optional): Filtrar por estado de aplicación (por ahora no se implementa, pero se deja preparado)
- `stepId` (number, optional): Filtrar por paso específico del proceso (por ahora no se implementa)

**Headers:**
```
Content-Type: application/json
```

**Respuesta Exitosa (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "applicationId": 1,
      "candidateId": 5,
      "fullName": "Juan Pérez García",
      "email": "juan.perez@example.com",
      "currentInterviewStep": {
        "id": 3,
        "name": "Entrevista Técnica",
        "orderIndex": 2
      },
      "averageScore": 8.5,
      "totalInterviews": 2,
      "applicationDate": "2024-01-15T10:30:00.000Z",
      "lastInterviewDate": "2024-01-20T14:00:00.000Z"
    },
    {
      "applicationId": 2,
      "candidateId": 7,
      "fullName": "María López Sánchez",
      "email": "maria.lopez@example.com",
      "currentInterviewStep": {
        "id": 2,
        "name": "Entrevista HR",
        "orderIndex": 1
      },
      "averageScore": null,
      "totalInterviews": 0,
      "applicationDate": "2024-01-16T09:15:00.000Z",
      "lastInterviewDate": null
    }
  ],
  "meta": {
    "positionId": 1,
    "totalCandidates": 2
  }
}
```

**Respuestas de Error:**

**400 Bad Request - ID inválido:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_POSITION_ID",
    "message": "El ID de posición proporcionado no es válido"
  }
}
```

**404 Not Found - Posición no encontrada:**
```json
{
  "success": false,
  "error": {
    "code": "POSITION_NOT_FOUND",
    "message": "No se encontró la posición con el ID proporcionado"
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
- **Acción:** Agregar método estático `findByPositionId(positionId: number)` para recuperar aplicaciones de una posición con relaciones necesarias
- **Relaciones a incluir:**
  - `candidate` (con `firstName`, `lastName`, `email`)
  - `interviewStep` (con `id`, `name`, `orderIndex`)
  - `interviews` (con `score`, `interviewDate`)

### 2. Capa de Aplicación (Application Layer)

**Archivo:** `backend/src/application/services/positionService.ts` (NUEVO)
- **Acción:** Crear nuevo servicio para lógica de posiciones
- **Funciones a crear:**
  - `getPositionCandidates(positionId: number)`: Orquesta la obtención de candidatos y cálculo de puntuaciones

**Archivo:** `backend/src/application/services/candidateService.ts`
- **Acción:** No requiere modificación (la lógica es específica de posiciones)

### 3. Capa de Presentación (Presentation Layer)

**Archivo:** `backend/src/presentation/controllers/positionController.ts` (NUEVO)
- **Acción:** Crear controlador para endpoints de posiciones
- **Funciones a crear:**
  - `getPositionCandidatesController(req: Request, res: Response)`: Maneja la petición HTTP

### 4. Rutas (Routes Layer)

**Archivo:** `backend/src/routes/positionRoutes.ts` (NUEVO)
- **Acción:** Crear archivo de rutas para posiciones
- **Ruta a crear:**
  - `GET /:id/candidates` → `getPositionCandidatesController`

**Archivo:** `backend/src/index.ts`
- **Acción:** Registrar las nuevas rutas de posiciones
- **Modificación:** Agregar `app.use('/positions', positionRoutes);`

### 5. Validación

**Archivo:** `backend/src/application/validator.ts`
- **Acción:** Agregar función de validación para ID de posición
- **Función a crear:**
  - `validatePositionId(id: any): number`: Valida y convierte el ID de posición

### 6. Documentación API

**Archivo:** `backend/api-spec.yaml`
- **Acción:** Agregar especificación OpenAPI para el nuevo endpoint
- **Sección a agregar:** Nuevo path `/positions/{id}/candidates` con documentación completa

## 🔨 Pasos de Implementación

### Paso 1: Validación de ID de Posición
1. Abrir `backend/src/application/validator.ts`
2. Agregar función `validatePositionId(id: any): number`
3. Validar que el ID sea un número válido y positivo
4. Lanzar error descriptivo si la validación falla

### Paso 2: Método en Modelo Application
1. Abrir `backend/src/domain/models/Application.ts`
2. Agregar método estático `findByPositionId(positionId: number)`
3. Usar Prisma para consultar aplicaciones con todas las relaciones necesarias:
   ```typescript
   const applications = await prisma.application.findMany({
     where: { positionId },
     include: {
       candidate: {
         select: {
           id: true,
           firstName: true,
           lastName: true,
           email: true
         }
       },
       interviewStep: {
         select: {
           id: true,
           name: true,
           orderIndex: true
         }
       },
       interviews: {
         select: {
           score: true,
           interviewDate: true
         },
         orderBy: {
           interviewDate: 'desc'
         }
       }
     }
   });
   ```
4. Retornar array de aplicaciones o array vacío

### Paso 3: Servicio de Aplicación
1. Crear `backend/src/application/services/positionService.ts`
2. Importar `Application` y `validatePositionId`
3. Crear función `getPositionCandidates(positionId: number)`:
   - Validar el ID de posición
   - Verificar que la posición existe (usar Prisma directamente o crear método en modelo Position)
   - Obtener aplicaciones usando `Application.findByPositionId()`
   - Transformar datos para calcular:
     - `fullName`: concatenar `firstName + " " + lastName`
     - `averageScore`: calcular media de `interviews` donde `score !== null`
     - `totalInterviews`: contar total de entrevistas
     - `lastInterviewDate`: fecha de la última entrevista (primer elemento del array ordenado)
   - Retornar array transformado

### Paso 4: Controlador
1. Crear `backend/src/presentation/controllers/positionController.ts`
2. Importar `getPositionCandidates` del servicio
3. Crear función `getPositionCandidatesController`:
   - Extraer `id` de `req.params.id`
   - Validar formato del ID
   - Llamar a `getPositionCandidates(positionId)`
   - Retornar respuesta JSON con estructura estándar
   - Manejar errores apropiadamente (400, 404, 500)

### Paso 5: Rutas
1. Crear `backend/src/routes/positionRoutes.ts`
2. Importar `Router` de Express y `getPositionCandidatesController`
3. Crear ruta `GET /:id/candidates` que llame al controlador
4. Exportar el router

### Paso 6: Registrar Rutas
1. Abrir `backend/src/index.ts`
2. Importar `positionRoutes`
3. Agregar `app.use('/positions', positionRoutes);` después de las rutas de candidatos

### Paso 7: Actualizar Documentación API
1. Abrir `backend/api-spec.yaml`
2. Agregar nuevo path `/positions/{id}/candidates`
3. Documentar:
   - Parámetros de ruta
   - Respuestas exitosas y de error
   - Ejemplos de request/response

### Paso 8: Tests Unitarios
1. Crear `backend/src/__tests__/application/services/positionService.test.ts`
2. Crear `backend/src/__tests__/presentation/controllers/positionController.test.ts`
3. Tests a implementar:
   - Validación de ID inválido
   - Posición no encontrada
   - Posición sin aplicaciones (retorna array vacío)
   - Cálculo correcto de puntuación media
   - Manejo de entrevistas sin score
   - Formato correcto de respuesta

## ✅ Criterios de Aceptación

### CA-1: Endpoint Funcional
- [ ] El endpoint responde correctamente a `GET /positions/:id/candidates`
- [ ] Retorna código 200 cuando la posición existe y tiene aplicaciones
- [ ] Retorna código 404 cuando la posición no existe
- [ ] Retorna código 400 cuando el ID no es válido

### CA-2: Estructura de Datos
- [ ] Cada elemento del array incluye todos los campos requeridos
- [ ] `fullName` está correctamente formateado (firstName + " " + lastName)
- [ ] `currentInterviewStep` incluye `id`, `name` y `orderIndex`
- [ ] `averageScore` es `null` cuando no hay entrevistas con score
- [ ] `totalInterviews` refleja el número correcto de entrevistas

### CA-3: Cálculo de Puntuación
- [ ] La puntuación media se calcula correctamente (suma de scores / cantidad)
- [ ] Solo se consideran entrevistas con `score !== null`
- [ ] Si no hay entrevistas con score, `averageScore` es `null`
- [ ] El cálculo maneja correctamente casos con 0, 1 o múltiples entrevistas

### CA-4: Rendimiento
- [ ] La consulta se ejecuta en menos de 500ms para hasta 100 aplicaciones
- [ ] Se utiliza una sola consulta a la base de datos (con includes de Prisma)
- [ ] No hay consultas N+1

### CA-5: Manejo de Errores
- [ ] Errores de validación retornan código 400 con mensaje descriptivo
- [ ] Errores de base de datos se manejan apropiadamente
- [ ] Errores inesperados retornan código 500 con mensaje genérico

### CA-6: Documentación
- [ ] El endpoint está documentado en `api-spec.yaml`
- [ ] Los ejemplos de request/response son correctos
- [ ] Los códigos de error están documentados

## 🧪 Tests Unitarios

### Tests del Servicio (`positionService.test.ts`)

```typescript
describe('getPositionCandidates', () => {
  it('debe retornar array vacío cuando la posición no tiene aplicaciones', async () => {
    // Arrange
    const positionId = 1;
    // Mock Application.findByPositionId para retornar []
    
    // Act
    const result = await getPositionCandidates(positionId);
    
    // Assert
    expect(result).toEqual([]);
  });

  it('debe calcular correctamente la puntuación media', async () => {
    // Arrange: Mock con 2 entrevistas con scores 8 y 9
    // Act
    const result = await getPositionCandidates(1);
    // Assert: averageScore debe ser 8.5
  });

  it('debe retornar null en averageScore cuando no hay entrevistas con score', async () => {
    // Arrange: Mock con entrevistas pero todas con score null
    // Act
    const result = await getPositionCandidates(1);
    // Assert: averageScore debe ser null
  });

  it('debe lanzar error cuando el ID de posición no es válido', async () => {
    // Arrange
    const invalidId = 'invalid';
    // Act & Assert
    await expect(getPositionCandidates(invalidId)).rejects.toThrow();
  });
});
```

### Tests del Controlador (`positionController.test.ts`)

```typescript
describe('getPositionCandidatesController', () => {
  it('debe retornar 200 con datos válidos', async () => {
    // Arrange: Mock request y response
    // Act
    await getPositionCandidatesController(mockReq, mockRes);
    // Assert: Verificar status 200 y estructura de respuesta
  });

  it('debe retornar 404 cuando la posición no existe', async () => {
    // Arrange: Mock para lanzar error de posición no encontrada
    // Act
    await getPositionCandidatesController(mockReq, mockRes);
    // Assert: Verificar status 404
  });

  it('debe retornar 400 cuando el ID es inválido', async () => {
    // Arrange: Mock request con ID inválido
    // Act
    await getPositionCandidatesController(mockReq, mockRes);
    // Assert: Verificar status 400
  });
});
```

## 🔒 Requisitos No Funcionales

### Seguridad

1. **Validación de Entrada:**
   - Validar que el `id` es un número entero positivo
   - Sanitizar el parámetro antes de usarlo en consultas
   - Prevenir inyección SQL (Prisma ya lo maneja, pero verificar)

2. **Autorización (Futuro):**
   - Preparar estructura para middleware de autenticación
   - Verificar que el usuario tiene permisos para ver la posición
   - Considerar restricciones por empresa (companyId)

3. **Rate Limiting:**
   - Aplicar límites de tasa de peticiones (implementar en el futuro)
   - Considerar límite de 100 peticiones por minuto por IP

### Rendimiento

1. **Optimización de Consultas:**
   - Usar `include` de Prisma para evitar consultas N+1
   - Considerar índices en base de datos:
     - Índice en `Application.positionId`
     - Índice en `Interview.applicationId`
     - Índice en `Interview.score` (para filtrado)

2. **Caché (Futuro):**
   - Considerar caché Redis para resultados frecuentes
   - TTL sugerido: 5 minutos
   - Invalidar caché cuando se actualiza una aplicación o entrevista

3. **Paginación (Futuro):**
   - Preparar estructura para paginación si hay muchas aplicaciones
   - Límite sugerido: 50 candidatos por página

### Escalabilidad

1. **Límites de Datos:**
   - El endpoint debe manejar hasta 1000 aplicaciones por posición
   - Si se supera, considerar paginación obligatoria

2. **Monitoreo:**
   - Agregar logging de tiempo de ejecución
   - Monitorear uso de memoria durante el cálculo de puntuaciones
   - Alertar si el tiempo de respuesta supera 1 segundo

### Mantenibilidad

1. **Código:**
   - Seguir principios SOLID
   - Separar lógica de cálculo de puntuación en función auxiliar
   - Usar tipos TypeScript estrictos
   - Agregar comentarios JSDoc a funciones públicas

2. **Logging:**
   - Registrar errores con contexto completo
   - Usar niveles de log apropiados (info, warn, error)
   - No exponer información sensible en logs

3. **Testing:**
   - Cobertura mínima del 80% para el nuevo código
   - Tests de integración para el flujo completo
   - Tests de rendimiento para validar tiempos de respuesta

## 📝 Notas de Implementación

### Consideraciones de Diseño

1. **Separación de Responsabilidades:**
   - El modelo `Application` maneja acceso a datos
   - El servicio `positionService` orquesta la lógica de negocio
   - El controlador maneja solo HTTP

2. **Transformación de Datos:**
   - La transformación de datos (cálculo de media, formato de nombre) debe hacerse en el servicio
   - El controlador solo formatea la respuesta HTTP

3. **Manejo de Nulls:**
   - `averageScore` puede ser `null` (no hay entrevistas con score)
   - `lastInterviewDate` puede ser `null` (no hay entrevistas)
   - Manejar estos casos explícitamente en el código

### Consulta SQL Esperada (Referencia)

La consulta Prisma generará algo similar a:

```sql
SELECT 
  a.id as applicationId,
  c.id as candidateId,
  c."firstName",
  c."lastName",
  c.email,
  is.id as stepId,
  is.name as stepName,
  is."orderIndex",
  AVG(i.score) FILTER (WHERE i.score IS NOT NULL) as averageScore,
  COUNT(i.id) as totalInterviews,
  MAX(i."interviewDate") as lastInterviewDate
FROM "Application" a
INNER JOIN "Candidate" c ON a."candidateId" = c.id
INNER JOIN "InterviewStep" is ON a."currentInterviewStep" = is.id
LEFT JOIN "Interview" i ON a.id = i."applicationId"
WHERE a."positionId" = $1
GROUP BY a.id, c.id, is.id
ORDER BY a."applicationDate" DESC;
```

### Estructura de Respuesta Detallada

```typescript
interface PositionCandidateResponse {
  success: boolean;
  data: Array<{
    applicationId: number;
    candidateId: number;
    fullName: string;
    email: string;
    currentInterviewStep: {
      id: number;
      name: string;
      orderIndex: number;
    };
    averageScore: number | null;
    totalInterviews: number;
    applicationDate: string; // ISO 8601
    lastInterviewDate: string | null; // ISO 8601
  }>;
  meta: {
    positionId: number;
    totalCandidates: number;
  };
}
```

## 🚀 Checklist de Implementación

### Desarrollo
- [ ] Crear función de validación `validatePositionId`
- [ ] Agregar método `findByPositionId` en modelo `Application`
- [ ] Crear servicio `positionService` con función `getPositionCandidates`
- [ ] Crear controlador `positionController` con función `getPositionCandidatesController`
- [ ] Crear archivo de rutas `positionRoutes.ts`
- [ ] Registrar rutas en `index.ts`
- [ ] Implementar cálculo de puntuación media
- [ ] Implementar formato de nombre completo
- [ ] Manejar casos edge (sin entrevistas, sin score, etc.)

### Testing
- [ ] Tests unitarios del servicio
- [ ] Tests unitarios del controlador
- [ ] Tests de integración del endpoint completo
- [ ] Test de rendimiento con 100+ aplicaciones
- [ ] Verificar cobertura de código >= 80%

### Documentación
- [ ] Actualizar `api-spec.yaml` con nuevo endpoint
- [ ] Agregar ejemplos de request/response
- [ ] Documentar códigos de error
- [ ] Actualizar README si es necesario

### Revisión
- [ ] Code review de la implementación
- [ ] Verificar que sigue principios SOLID
- [ ] Verificar que sigue arquitectura DDD
- [ ] Verificar manejo de errores
- [ ] Verificar logging apropiado

### Despliegue
- [ ] Verificar que no hay errores de compilación TypeScript
- [ ] Verificar que las migraciones de Prisma están actualizadas
- [ ] Probar endpoint en ambiente de desarrollo
- [ ] Verificar rendimiento en ambiente de desarrollo

## 📚 Referencias

- [Documentación de Buenas Prácticas](./BUENAS_PRACTICAS.md)
- [Documentación del Modelo de Datos](./DOCUMENTACION_MODELO_DATOS.md)
- [Especificación API](./../backend/api-spec.yaml)
- [Prisma Query API](https://www.prisma.io/docs/concepts/components/prisma-client/relation-queries)

---

**Última actualización:** 2024-01-XX  
**Versión:** 1.0  
**Autor:** Equipo de Desarrollo

