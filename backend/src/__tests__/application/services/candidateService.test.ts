import { updateCandidateStage } from '../../../application/services/candidateService';
import { Candidate } from '../../../domain/models/Candidate';
import { Application } from '../../../domain/models/Application';
import { validateCandidateId, validateApplicationId, validateInterviewStepId } from '../../../application/validator';

// Mock de los módulos
jest.mock('../../../domain/models/Candidate');
jest.mock('../../../domain/models/Application');
jest.mock('../../../application/validator');

describe('updateCandidateStage', () => {
    const mockValidateCandidateId = validateCandidateId as jest.MockedFunction<typeof validateCandidateId>;
    const mockValidateApplicationId = validateApplicationId as jest.MockedFunction<typeof validateApplicationId>;
    const mockValidateInterviewStepId = validateInterviewStepId as jest.MockedFunction<typeof validateInterviewStepId>;
    const mockCandidateFindOne = Candidate.findOne as jest.MockedFunction<typeof Candidate.findOne>;
    const mockApplicationFindOne = Application.findOne as jest.MockedFunction<typeof Application.findOne>;
    const mockApplicationUpdateInterviewStep = Application.updateInterviewStep as jest.MockedFunction<typeof Application.updateInterviewStep>;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('debe actualizar correctamente la etapa de una aplicación', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 1;
        const interviewStepId = 3;

        const mockCandidate = {
            id: candidateId,
            firstName: 'John',
            lastName: 'Doe',
            email: 'john.doe@example.com'
        } as Candidate;

        const mockApplication = {
            id: applicationId,
            candidateId: candidateId,
            positionId: 1,
            applicationDate: new Date('2024-01-15'),
            currentInterviewStep: 2,
            notes: 'Test notes'
        } as Application;

        const mockUpdatedApplication = {
            id: applicationId,
            candidateId: candidateId,
            positionId: 1,
            applicationDate: new Date('2024-01-15'),
            currentInterviewStep: interviewStepId,
            notes: 'Test notes',
            interviewStep: {
                id: interviewStepId,
                name: 'Entrevista Técnica',
                orderIndex: 2,
                interviewFlowId: 1
            }
        } as Application;

        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockReturnValue(interviewStepId);
        mockCandidateFindOne.mockResolvedValue(mockCandidate);
        mockApplicationFindOne.mockResolvedValue(mockApplication);
        mockApplicationUpdateInterviewStep.mockResolvedValue(mockUpdatedApplication);

        // Act
        const result = await updateCandidateStage(candidateId, applicationId, interviewStepId);

        // Assert
        expect(result).toEqual(mockUpdatedApplication);
        expect(mockValidateCandidateId).toHaveBeenCalledWith(candidateId);
        expect(mockValidateApplicationId).toHaveBeenCalledWith(applicationId);
        expect(mockValidateInterviewStepId).toHaveBeenCalledWith(interviewStepId);
        expect(mockCandidateFindOne).toHaveBeenCalledWith(candidateId);
        expect(mockApplicationFindOne).toHaveBeenCalledWith(applicationId);
        expect(mockApplicationUpdateInterviewStep).toHaveBeenCalledWith(applicationId, interviewStepId);
    });

    it('debe lanzar error cuando el candidato no existe', async () => {
        // Arrange
        const candidateId = 999;
        const applicationId = 1;
        const interviewStepId = 3;

        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockReturnValue(interviewStepId);
        mockCandidateFindOne.mockResolvedValue(null);

        // Act & Assert
        await expect(updateCandidateStage(candidateId, applicationId, interviewStepId)).rejects.toThrow(
            'No se encontró el candidato con el ID proporcionado'
        );
        expect(mockCandidateFindOne).toHaveBeenCalledWith(candidateId);
        expect(mockApplicationFindOne).not.toHaveBeenCalled();
        expect(mockApplicationUpdateInterviewStep).not.toHaveBeenCalled();
    });

    it('debe lanzar error cuando la aplicación no existe', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 999;
        const interviewStepId = 3;

        const mockCandidate = {
            id: candidateId,
            firstName: 'John',
            lastName: 'Doe'
        } as Candidate;

        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockReturnValue(interviewStepId);
        mockCandidateFindOne.mockResolvedValue(mockCandidate);
        mockApplicationFindOne.mockResolvedValue(null);

        // Act & Assert
        await expect(updateCandidateStage(candidateId, applicationId, interviewStepId)).rejects.toThrow(
            'No se encontró la aplicación con el ID proporcionado'
        );
        expect(mockApplicationFindOne).toHaveBeenCalledWith(applicationId);
        expect(mockApplicationUpdateInterviewStep).not.toHaveBeenCalled();
    });

    it('debe lanzar error cuando la aplicación no pertenece al candidato', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 1;
        const interviewStepId = 3;

        const mockCandidate = {
            id: candidateId,
            firstName: 'John',
            lastName: 'Doe'
        } as Candidate;

        const mockApplication = {
            id: applicationId,
            candidateId: 2, // Diferente al candidateId
            positionId: 1
        } as Application;

        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockReturnValue(interviewStepId);
        mockCandidateFindOne.mockResolvedValue(mockCandidate);
        mockApplicationFindOne.mockResolvedValue(mockApplication);

        // Act & Assert
        await expect(updateCandidateStage(candidateId, applicationId, interviewStepId)).rejects.toThrow(
            'La aplicación no pertenece al candidato especificado'
        );
        expect(mockApplicationUpdateInterviewStep).not.toHaveBeenCalled();
    });

    it('debe lanzar error cuando la etapa no pertenece al flujo', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 1;
        const interviewStepId = 999;

        const mockCandidate = {
            id: candidateId,
            firstName: 'John',
            lastName: 'Doe'
        } as Candidate;

        const mockApplication = {
            id: applicationId,
            candidateId: candidateId,
            positionId: 1
        } as Application;

        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockReturnValue(interviewStepId);
        mockCandidateFindOne.mockResolvedValue(mockCandidate);
        mockApplicationFindOne.mockResolvedValue(mockApplication);
        mockApplicationUpdateInterviewStep.mockRejectedValue(
            new Error('La etapa especificada no pertenece al flujo de entrevista de la posición')
        );

        // Act & Assert
        await expect(updateCandidateStage(candidateId, applicationId, interviewStepId)).rejects.toThrow(
            'La etapa especificada no pertenece al flujo de entrevista de la posición'
        );
        expect(mockApplicationUpdateInterviewStep).toHaveBeenCalledWith(applicationId, interviewStepId);
    });

    it('debe validar que los IDs son números positivos', async () => {
        // Arrange
        mockValidateCandidateId.mockImplementation(() => {
            throw new Error('El ID de candidato proporcionado no es válido');
        });

        // Act & Assert
        await expect(updateCandidateStage(-1, 1, 3)).rejects.toThrow('El ID de candidato proporcionado no es válido');
        expect(mockCandidateFindOne).not.toHaveBeenCalled();
    });

    it('debe validar que applicationId es un número positivo', async () => {
        // Arrange
        const candidateId = 1;
        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockImplementation(() => {
            throw new Error('El ID de aplicación proporcionado no es válido');
        });

        // Act & Assert
        await expect(updateCandidateStage(candidateId, 0, 3)).rejects.toThrow('El ID de aplicación proporcionado no es válido');
        expect(mockCandidateFindOne).not.toHaveBeenCalled();
    });

    it('debe validar que interviewStepId es un número positivo', async () => {
        // Arrange
        const candidateId = 1;
        const applicationId = 1;
        mockValidateCandidateId.mockReturnValue(candidateId);
        mockValidateApplicationId.mockReturnValue(applicationId);
        mockValidateInterviewStepId.mockImplementation(() => {
            throw new Error('El ID de etapa proporcionado no es válido');
        });

        // Act & Assert
        await expect(updateCandidateStage(candidateId, applicationId, -1)).rejects.toThrow('El ID de etapa proporcionado no es válido');
        expect(mockCandidateFindOne).not.toHaveBeenCalled();
    });
});

