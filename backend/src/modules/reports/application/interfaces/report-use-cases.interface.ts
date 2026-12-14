import { CreateReportDto } from '../dtos/create-report.dto';
import { CreateReportResponseDto } from '../dtos/report-response.dto';

export const CREATE_REPORT_USE_CASE = Symbol('CREATE_REPORT_USE_CASE');

export interface CreateReportCommand {
  readonly reporterId: string;
  readonly dto: CreateReportDto;
  readonly evidenceBuffers?: readonly Buffer[];
}

export interface ICreateReportUseCase {
  execute(command: CreateReportCommand): Promise<CreateReportResponseDto>;
}
