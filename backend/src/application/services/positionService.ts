import { Application } from '../../domain/models/Application';
import { Position } from '../../domain/models/Position';
import { validatePositionId } from '../validator';

/**
 * Obtiene todos los candidatos en proceso para una posición específica
 * @param positionId - ID de la posición
 * @returns Array de candidatos con información para vista Kanban
 */
export const getPositionCandidates = async (positionId: number) => {
    // Validar el ID de posición
    const validPositionId = validatePositionId(positionId);

    // Verificar que la posición existe
    const position = await Position.findOne(validPositionId);
    if (!position) {
        throw new Error('No se encontró la posición con el ID proporcionado');
    }

    // Obtener todas las aplicaciones para esta posición
    const applications = await Application.findByPositionId(validPositionId);

    // Transformar los datos para la respuesta
    const candidates = applications.map(application => {
        // Calcular nombre completo
        const fullName = application.candidate
            ? `${application.candidate.firstName} ${application.candidate.lastName}`
            : '';

        // Calcular puntuación media (solo entrevistas con score no nulo)
        // Las interviews vienen como objetos planos de Prisma con score e interviewDate
        const interviews = application.interviews || [];
        const interviewsWithScore = interviews.filter(
            (interview: any) => interview.score !== null && interview.score !== undefined
        );

        let averageScore: number | null = null;
        if (interviewsWithScore.length > 0) {
            const sum = interviewsWithScore.reduce((acc: number, interview: any) => {
                return acc + (interview.score || 0);
            }, 0);
            averageScore = sum / interviewsWithScore.length;
        }

        // Total de entrevistas
        const totalInterviews = interviews.length;

        // Fecha de la última entrevista (primer elemento del array ordenado desc)
        // interviewDate viene como Date de Prisma
        const lastInterviewDate = interviews.length > 0 && interviews[0].interviewDate
            ? new Date(interviews[0].interviewDate)
            : null;

        return {
            applicationId: application.id!,
            candidateId: application.candidateId,
            fullName: fullName,
            email: application.candidate?.email || '',
            currentInterviewStep: application.interviewStep
                ? {
                    id: application.interviewStep.id,
                    name: application.interviewStep.name,
                    orderIndex: application.interviewStep.orderIndex
                }
                : null,
            averageScore: averageScore,
            totalInterviews: totalInterviews,
            applicationDate: application.applicationDate,
            lastInterviewDate: lastInterviewDate
        };
    });

    return candidates;
};

