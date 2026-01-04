import { Request, Response } from 'express';
import { getPositionCandidatesController } from '../../../presentation/controllers/positionController';
import { getPositionCandidates } from '../../../application/services/positionService';
import { validatePositionId } from '../../../application/validator';

// Mock de los módulos
jest.mock('../../../application/services/positionService');
jest.mock('../../../application/validator');

describe('getPositionCandidatesController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockJson: jest.Mock;
    let mockStatus: jest.Mock;

    const mockGetPositionCandidates = getPositionCandidates as jest.MockedFunction<typeof getPositionCandidates>;
    const mockValidatePositionId = validatePositionId as jest.MockedFunction<typeof validatePositionId>;

    beforeEach(() => {
        jest.clearAllMocks();

        mockJson = jest.fn();
        mockStatus = jest.fn().mockReturnValue({ json: mockJson });
        
        mockRequest = {
            params: {
                id: '1'
            }
        };

        mockResponse = {
            status: mockStatus,
            json: mockJson
        };
    });

    it('debe retornar 200 con datos válidos', async () => {
        // Arrange
        const positionId = 1;
        const mockCandidates = [
            {
                applicationId: 1,
                candidateId: 5,
                fullName: 'Juan Pérez García',
                email: 'juan.perez@example.com',
                currentInterviewStep: {
                    id: 3,
                    name: 'Entrevista Técnica',
                    orderIndex: 2
                },
                averageScore: 8.5,
                totalInterviews: 2,
                applicationDate: new Date('2024-01-15'),
                lastInterviewDate: new Date('2024-01-20')
            }
        ];

        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockResolvedValue(mockCandidates);

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockValidatePositionId).toHaveBeenCalledWith('1');
        expect(mockGetPositionCandidates).toHaveBeenCalledWith(positionId);
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({
            success: true,
            data: mockCandidates,
            meta: {
                positionId: positionId,
                totalCandidates: 1
            }
        });
    });

    it('debe retornar 400 cuando el ID es inválido', async () => {
        // Arrange
        mockValidatePositionId.mockImplementation(() => {
            throw new Error('El ID de posición proporcionado no es válido');
        });

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INVALID_POSITION_ID',
                message: 'El ID de posición proporcionado no es válido'
            }
        });
        expect(mockGetPositionCandidates).not.toHaveBeenCalled();
    });

    it('debe retornar 404 cuando la posición no existe', async () => {
        // Arrange
        const positionId = 999;
        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockRejectedValue(
            new Error('No se encontró la posición con el ID proporcionado')
        );

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(404);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'POSITION_NOT_FOUND',
                message: 'No se encontró la posición con el ID proporcionado'
            }
        });
    });

    it('debe retornar 400 para otros errores de negocio', async () => {
        // Arrange
        const positionId = 1;
        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockRejectedValue(
            new Error('Error de validación de datos')
        );

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(400);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'BAD_REQUEST',
                message: 'Error de validación de datos'
            }
        });
    });

    it('debe retornar 500 para errores desconocidos', async () => {
        // Arrange
        const positionId = 1;
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        
        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockRejectedValue('Error desconocido');

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(consoleErrorSpy).toHaveBeenCalled();
        expect(mockStatus).toHaveBeenCalledWith(500);
        expect(mockJson).toHaveBeenCalledWith({
            success: false,
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Error interno del servidor'
            }
        });

        consoleErrorSpy.mockRestore();
    });

    it('debe retornar array vacío cuando no hay candidatos', async () => {
        // Arrange
        const positionId = 1;
        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockResolvedValue([]);

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockStatus).toHaveBeenCalledWith(200);
        expect(mockJson).toHaveBeenCalledWith({
            success: true,
            data: [],
            meta: {
                positionId: positionId,
                totalCandidates: 0
            }
        });
    });

    it('debe manejar ID como string y convertirlo correctamente', async () => {
        // Arrange
        mockRequest.params = { id: '123' };
        const positionId = 123;
        mockValidatePositionId.mockReturnValue(positionId);
        mockGetPositionCandidates.mockResolvedValue([]);

        // Act
        await getPositionCandidatesController(mockRequest as Request, mockResponse as Response);

        // Assert
        expect(mockValidatePositionId).toHaveBeenCalledWith('123');
        expect(mockGetPositionCandidates).toHaveBeenCalledWith(positionId);
    });
});

