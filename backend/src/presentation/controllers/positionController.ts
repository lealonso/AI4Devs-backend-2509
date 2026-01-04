import { Request, Response } from 'express';
import { getPositionCandidates } from '../../application/services/positionService';
import { validatePositionId } from '../../application/validator';

/**
 * Controlador para obtener los candidatos de una posición
 * @param req - Request de Express con el ID de posición en params
 * @param res - Response de Express
 */
export const getPositionCandidatesController = async (req: Request, res: Response) => {
    try {
        // Extraer y validar el ID de posición
        const positionIdParam = req.params.id;
        
        let positionId: number;
        try {
            positionId = validatePositionId(positionIdParam);
        } catch (error: unknown) {
            if (error instanceof Error) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_POSITION_ID',
                        message: error.message
                    }
                });
            }
            return res.status(400).json({
                success: false,
                error: {
                    code: 'INVALID_POSITION_ID',
                    message: 'El ID de posición proporcionado no es válido'
                }
            });
        }

        // Obtener los candidatos de la posición
        const candidates = await getPositionCandidates(positionId);

        // Retornar respuesta exitosa con estructura estándar
        res.status(200).json({
            success: true,
            data: candidates,
            meta: {
                positionId: positionId,
                totalCandidates: candidates.length
            }
        });
    } catch (error: unknown) {
        if (error instanceof Error) {
            // Verificar si es error de posición no encontrada
            if (error.message === 'No se encontró la posición con el ID proporcionado') {
                return res.status(404).json({
                    success: false,
                    error: {
                        code: 'POSITION_NOT_FOUND',
                        message: error.message
                    }
                });
            }
            
            // Otros errores de validación o negocio
            return res.status(400).json({
                success: false,
                error: {
                    code: 'BAD_REQUEST',
                    message: error.message
                }
            });
        }
        
        // Error desconocido
        console.error('Error inesperado en getPositionCandidatesController:', error);
        res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Error interno del servidor'
            }
        });
    }
};

