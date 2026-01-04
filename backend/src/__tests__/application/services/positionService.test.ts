import { getPositionCandidates } from '../../../application/services/positionService';
import { Application } from '../../../domain/models/Application';
import { Position } from '../../../domain/models/Position';
import { validatePositionId } from '../../../application/validator';

// Mock de los módulos
jest.mock('../../../domain/models/Application');
jest.mock('../../../domain/models/Position');
jest.mock('../../../application/validator');

describe('getPositionCandidates', () => {
    const mockValidatePositionId = validatePositionId as jest.MockedFunction<typeof validatePositionId>;
    const mockPositionFindOne = Position.findOne as jest.MockedFunction<typeof Position.findOne>;
    const mockApplicationFindByPositionId = Application.findByPositionId as jest.MockedFunction<typeof Application.findByPositionId>;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('debe retornar array vacío cuando la posición no tiene aplicaciones', async () => {
        // Arrange
        const positionId = 1;
        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId,
            companyId: 1,
            interviewFlowId: 1,
            title: 'Desarrollador Full Stack',
            description: 'Descripción',
            status: 'Published',
            isVisible: true,
            location: 'Madrid',
            jobDescription: 'Job description'
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue([]);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result).toEqual([]);
        expect(mockValidatePositionId).toHaveBeenCalledWith(positionId);
        expect(mockPositionFindOne).toHaveBeenCalledWith(positionId);
        expect(mockApplicationFindByPositionId).toHaveBeenCalledWith(positionId);
    });

    it('debe calcular correctamente la puntuación media', async () => {
        // Arrange
        const positionId = 1;
        const mockApplication = {
            id: 1,
            candidateId: 5,
            positionId: positionId,
            applicationDate: new Date('2024-01-15'),
            currentInterviewStep: 3,
            candidate: {
                id: 5,
                firstName: 'Juan',
                lastName: 'Pérez',
                email: 'juan.perez@example.com'
            },
            interviewStep: {
                id: 3,
                name: 'Entrevista Técnica',
                orderIndex: 2
            },
            interviews: [
                { score: 8, interviewDate: new Date('2024-01-20') },
                { score: 9, interviewDate: new Date('2024-01-18') }
            ]
        };

        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue([mockApplication] as any);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0].averageScore).toBe(8.5);
        expect(result[0].totalInterviews).toBe(2);
        expect(result[0].fullName).toBe('Juan Pérez');
    });

    it('debe retornar null en averageScore cuando no hay entrevistas con score', async () => {
        // Arrange
        const positionId = 1;
        const mockApplication = {
            id: 1,
            candidateId: 7,
            positionId: positionId,
            applicationDate: new Date('2024-01-16'),
            currentInterviewStep: 2,
            candidate: {
                id: 7,
                firstName: 'María',
                lastName: 'López',
                email: 'maria.lopez@example.com'
            },
            interviewStep: {
                id: 2,
                name: 'Entrevista HR',
                orderIndex: 1
            },
            interviews: [
                { score: null, interviewDate: new Date('2024-01-17') },
                { score: undefined, interviewDate: new Date('2024-01-18') }
            ]
        };

        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue([mockApplication] as any);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0].averageScore).toBeNull();
        expect(result[0].totalInterviews).toBe(2);
    });

    it('debe retornar null en averageScore y 0 en totalInterviews cuando no hay entrevistas', async () => {
        // Arrange
        const positionId = 1;
        const mockApplication = {
            id: 1,
            candidateId: 7,
            positionId: positionId,
            applicationDate: new Date('2024-01-16'),
            currentInterviewStep: 2,
            candidate: {
                id: 7,
                firstName: 'María',
                lastName: 'López',
                email: 'maria.lopez@example.com'
            },
            interviewStep: {
                id: 2,
                name: 'Entrevista HR',
                orderIndex: 1
            },
            interviews: []
        };

        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue([mockApplication] as any);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result).toHaveLength(1);
        expect(result[0].averageScore).toBeNull();
        expect(result[0].totalInterviews).toBe(0);
        expect(result[0].lastInterviewDate).toBeNull();
    });

    it('debe lanzar error cuando el ID de posición no es válido', async () => {
        // Arrange
        const invalidId = 'invalid';
        mockValidatePositionId.mockImplementation(() => {
            throw new Error('El ID de posición proporcionado no es válido');
        });

        // Act & Assert
        await expect(getPositionCandidates(invalidId as any)).rejects.toThrow('El ID de posición proporcionado no es válido');
        expect(mockPositionFindOne).not.toHaveBeenCalled();
        expect(mockApplicationFindByPositionId).not.toHaveBeenCalled();
    });

    it('debe lanzar error cuando la posición no existe', async () => {
        // Arrange
        const positionId = 999;
        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue(null);

        // Act & Assert
        await expect(getPositionCandidates(positionId)).rejects.toThrow('No se encontró la posición con el ID proporcionado');
        expect(mockApplicationFindByPositionId).not.toHaveBeenCalled();
    });

    it('debe incluir lastInterviewDate cuando hay entrevistas', async () => {
        // Arrange
        const positionId = 1;
        const lastInterviewDate = new Date('2024-01-20');
        const mockApplication = {
            id: 1,
            candidateId: 5,
            positionId: positionId,
            applicationDate: new Date('2024-01-15'),
            currentInterviewStep: 3,
            candidate: {
                id: 5,
                firstName: 'Juan',
                lastName: 'Pérez',
                email: 'juan.perez@example.com'
            },
            interviewStep: {
                id: 3,
                name: 'Entrevista Técnica',
                orderIndex: 2
            },
            interviews: [
                { score: 8, interviewDate: lastInterviewDate },
                { score: 9, interviewDate: new Date('2024-01-18') }
            ]
        };

        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue([mockApplication] as any);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result[0].lastInterviewDate).toEqual(lastInterviewDate);
    });

    it('debe manejar múltiples candidatos correctamente', async () => {
        // Arrange
        const positionId = 1;
        const mockApplications = [
            {
                id: 1,
                candidateId: 5,
                positionId: positionId,
                applicationDate: new Date('2024-01-15'),
                currentInterviewStep: 3,
                candidate: {
                    id: 5,
                    firstName: 'Juan',
                    lastName: 'Pérez',
                    email: 'juan.perez@example.com'
                },
                interviewStep: {
                    id: 3,
                    name: 'Entrevista Técnica',
                    orderIndex: 2
                },
                interviews: [{ score: 8, interviewDate: new Date('2024-01-20') }]
            },
            {
                id: 2,
                candidateId: 7,
                positionId: positionId,
                applicationDate: new Date('2024-01-16'),
                currentInterviewStep: 2,
                candidate: {
                    id: 7,
                    firstName: 'María',
                    lastName: 'López',
                    email: 'maria.lopez@example.com'
                },
                interviewStep: {
                    id: 2,
                    name: 'Entrevista HR',
                    orderIndex: 1
                },
                interviews: []
            }
        ];

        mockValidatePositionId.mockReturnValue(positionId);
        mockPositionFindOne.mockResolvedValue({
            id: positionId
        } as Position);
        mockApplicationFindByPositionId.mockResolvedValue(mockApplications as any);

        // Act
        const result = await getPositionCandidates(positionId);

        // Assert
        expect(result).toHaveLength(2);
        expect(result[0].fullName).toBe('Juan Pérez');
        expect(result[1].fullName).toBe('María López');
        expect(result[0].averageScore).toBe(8);
        expect(result[1].averageScore).toBeNull();
    });
});

