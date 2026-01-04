import { Request, Response } from 'express';
import { addCandidate, findCandidateById, updateCandidateStage } from '../../application/services/candidateService';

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

export { addCandidate };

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
                applicationDate: updatedApplication.applicationDate instanceof Date 
                    ? updatedApplication.applicationDate.toISOString() 
                    : updatedApplication.applicationDate,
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
            if (error.message.includes('no pertenece al candidato')) {
                return res.status(404).json({
                    success: false,
                    error: {
                        code: 'APPLICATION_NOT_FOUND',
                        message: error.message
                    }
                });
            }
            if (error.message.includes('no es válido') || error.message.includes('debe ser un número')) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: 'VALIDATION_ERROR',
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