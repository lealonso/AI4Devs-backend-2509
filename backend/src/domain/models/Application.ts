import { PrismaClient } from '@prisma/client';
import { Interview } from './Interview';

const prisma = new PrismaClient();

export class Application {
    id?: number;
    positionId: number;
    candidateId: number;
    applicationDate: Date;
    currentInterviewStep: number;
    notes?: string;
    interviews: Interview[];
    candidate?: {
        id: number;
        firstName: string;
        lastName: string;
        email: string;
    };
    interviewStep?: {
        id: number;
        name: string;
        orderIndex: number;
        interviewFlowId?: number;
    };

    constructor(data: any) {
        this.id = data.id;
        this.positionId = data.positionId;
        this.candidateId = data.candidateId;
        this.applicationDate = new Date(data.applicationDate);
        this.currentInterviewStep = data.currentInterviewStep;
        this.notes = data.notes;
        this.interviews = data.interviews || [];
        this.candidate = data.candidate;
        this.interviewStep = data.interviewStep;
    }

    async save() {
        const applicationData: any = {
            positionId: this.positionId,
            candidateId: this.candidateId,
            applicationDate: this.applicationDate,
            currentInterviewStep: this.currentInterviewStep,
            notes: this.notes,
        };

        if (this.id) {
            return await prisma.application.update({
                where: { id: this.id },
                data: applicationData,
            });
        } else {
            return await prisma.application.create({
                data: applicationData,
            });
        }
    }

    static async findOne(id: number): Promise<Application | null> {
        const data = await prisma.application.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Application(data);
    }

    static async findByPositionId(positionId: number): Promise<Application[]> {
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
        
        return applications.map(app => new Application(app));
    }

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
}
