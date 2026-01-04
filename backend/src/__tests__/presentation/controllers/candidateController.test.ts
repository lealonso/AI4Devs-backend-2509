import { Request, Response } from 'express';
import { updateCandidateStageController } from '../../../presentation/controllers/candidateController';
import { updateCandidateStage } from '../../../application/services/candidateService';

// Mock del módulo de servicio
jest.mock('../../../application/services/candidateService');

describe('updateCandidateStageController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockJson: jest.Mock;
    let mockStatus: jest.Mock;

    const mockUpdateCandidateStage = updateCandidateStage as jest.MockedFunction<typeof updateCandidateStage>;

    beforeEach(() => {
        jest.clearAllMocks();

        mockJson = jest.fn();
        mockStatus = jest.fn().mockReturnValue({ json: mockJson });
        
        mockRequest = {
            params: {
                id: '1'
            },
            body: {
                applicationId: 1,
                interviewStepId: 3
            }
        };

        mockResponse = {
            status: mockStatus,
            json: mockJson
        };
    });

    it('debe retornar 200 con datos actualizados', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 1;
        const interviewStepId = 3;

        const mockUpdatedApplication = {
            id: applicationId,
            candidateId: candidateId,
            positionId: 2,
            applicationDate: new Date('2024-01-15T10:30:00.000Z'),
            notes: 'Candidato prometedor',
            interviewStep: {
                id: interviewStepId,
                name: 'Entrevista Técnica',
                orderIndex: 2,
                interviewFlowId: 1
            }
        };

        mockUpdateCandidateStage.mockResolvedValue(mockUpdatedApplication as any);

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockUpdateCandidateStage).toHaveBeenCalledWith(candidateId, applicationId, interviewStepId);
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({
            success: true,
            data: {
                id: applicationId,
                candidateId: candidateId,
                positionId: 2,
                applicationDate: '2024-01-15T10:30:00.000Z',
                notes: 'Candidato prometedor',
                currentInterviewStep: {
                    id: interviewStepId,
                    name: 'Entrevista Técnica',
                    orderIndex: 2,
                    interviewFlowId: 1
                }
            }
        });
    });

    it('debe retornar 400 cuando el ID de candidato es inválido', async () => {
        // Arrange
        mockRequest.params = { id: 'abc' };

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INVALID_CANDIDATE_ID',
                message: 'El ID de candidato proporcionado no es válido'
            }
        });
        expect(mockUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('debe retornar 400 cuando el ID de candidato es negativo', async () => {
        // Arrange
        mockRequest.params = { id: '-1' };

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INVALID_CANDIDATE_ID',
                message: 'El ID de candidato proporcionado no es válido'
            }
        });
        expect(mockUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('debe retornar 400 cuando faltan campos requeridos - sin applicationId', async () => {
        // Arrange
        mockRequest.body = {
            interviewStepId: 3
        };

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'MISSING_REQUIRED_FIELDS',
                message: 'Los campos \'applicationId\' y \'interviewStepId\' son requeridos'
            }
        });
        expect(mockUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('debe retornar 400 cuando faltan campos requeridos - sin interviewStepId', async () => {
        // Arrange
        mockRequest.body = {
            applicationId: 1
        };

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'MISSING_REQUIRED_FIELDS',
                message: 'Los campos \'applicationId\' y \'interviewStepId\' son requeridos'
            }
        });
        expect(mockUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('debe retornar 404 cuando el candidato no existe', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('No se encontró el candidato con el ID proporcionado')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(404);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'CANDIDATE_NOT_FOUND',
                message: 'No se encontró el candidato con el ID proporcionado'
            }
        });
    });

    it('debe retornar 404 cuando la aplicación no existe', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('No se encontró la aplicación con el ID proporcionado')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(404);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'APPLICATION_NOT_FOUND',
                message: 'No se encontró la aplicación con el ID proporcionado'
            }
        });
    });

    it('debe retornar 404 cuando la aplicación no pertenece al candidato', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('La aplicación no pertenece al candidato especificado')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(404);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'APPLICATION_NOT_FOUND',
                message: 'La aplicación no pertenece al candidato especificado'
            }
        });
    });

    it('debe retornar 404 cuando la etapa no existe', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('No se encontró la etapa con el ID proporcionado')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(404);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INTERVIEW_STEP_NOT_FOUND',
                message: 'No se encontró la etapa con el ID proporcionado'
            }
        });
    });

    it('debe retornar 400 cuando la etapa no pertenece al flujo', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('La etapa especificada no pertenece al flujo de entrevista de la posición')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'STEP_NOT_IN_FLOW',
                message: 'La etapa especificada no pertenece al flujo de entrevista de la posición'
            }
        });
    });

    it('debe retornar 400 cuando hay un error de validación', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue(
            new Error('El ID de aplicación proporcionado no es válido')
        );

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'VALIDATION_ERROR',
                message: 'El ID de aplicación proporcionado no es válido'
            }
        });
    });

    it('debe retornar 500 cuando hay un error desconocido', async () => {
        // Arrange
        mockUpdateCandidateStage.mockRejectedValue('Error desconocido');

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(500);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Error interno del servidor'
            }
        });
    });

    it('debe convertir correctamente la fecha a ISO 8601', async () => {
        // Arrange
        const mockUpdatedApplication = {
            id: 1,
            candidateId: 1,
            positionId: 2,
            applicationDate: new Date('2024-01-15T10:30:00.000Z'),
            notes: null,
            interviewStep: {
                id: 3,
                name: 'Entrevista Técnica',
                orderIndex: 2,
                interviewFlowId: 1
            }
        };

        mockUpdateCandidateStage.mockResolvedValue(mockUpdatedApplication as any);

        // Act
        await updateCandidateStageController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockJson).toHaveBeenCalledWith({
            success: true,
            data: {
                id: 1,
                candidateId: 1,
                positionId: 2,
                applicationDate: '2024-01-15T10:30:00.000Z',
                notes: null,
                currentInterviewStep: {
                    id: 3,
                    name: 'Entrevista Técnica',
                    orderIndex: 2,
                    interviewFlowId: 1
                }
            }
        });
    });
});

