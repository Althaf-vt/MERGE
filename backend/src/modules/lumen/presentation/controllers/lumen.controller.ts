import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { UserSessionGuard } from '../../../../shared/infrastructure/security/guards/user-session.guard';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { API_ENDPOINTS } from '../../../../shared/presentation/constants/api-endpoints.constant';
import { RESPONSE_MESSAGES } from '../../../../shared/presentation/constants/response-messages.constant';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ApiResponseHelper } from '../../../../shared/presentation/utils/api-response.helper';
import {
  ApproveLumenRecommendationDto,
  GetUserLumenFeedQueryDto,
  ToggleUserLumenDto,
} from '../../application/dtos/lumen-user-requests.dto';
import {
  ApproveLumenRecommendationResponseDto,
  DiscardLumenRecommendationResponseDto,
  ToggleUserLumenResponseDto,
  UserLumenFeedResponseDto,
  UserLumenRecommendationDetailResponseDto,
} from '../../application/dtos/lumen-user-responses.dto';
import {
  APPROVE_LUMEN_RECOMMENDATION_USE_CASE,
  DISCARD_LUMEN_RECOMMENDATION_USE_CASE,
  GET_USER_LUMEN_DETAIL_USE_CASE,
  GET_USER_LUMEN_FEED_USE_CASE,
  IApproveLumenRecommendationUseCase,
  IDiscardLumenRecommendationUseCase,
  IGetUserLumenDetailUseCase,
  IGetUserLumenFeedUseCase,
  IToggleUserLumenUseCase,
  TOGGLE_USER_LUMEN_USE_CASE,
} from '../../application/interfaces/lumen-user.use-cases.interface';

@Controller(API_ENDPOINTS.LUMEN.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class LumenController {
  constructor(
    @Inject(TOGGLE_USER_LUMEN_USE_CASE)
    private readonly _toggleUserLumenUseCase: IToggleUserLumenUseCase,
    @Inject(GET_USER_LUMEN_FEED_USE_CASE)
    private readonly _getUserLumenFeedUseCase: IGetUserLumenFeedUseCase,
    @Inject(GET_USER_LUMEN_DETAIL_USE_CASE)
    private readonly _getUserLumenDetailUseCase: IGetUserLumenDetailUseCase,
    @Inject(APPROVE_LUMEN_RECOMMENDATION_USE_CASE)
    private readonly _approveLumenRecommendationUseCase: IApproveLumenRecommendationUseCase,
    @Inject(DISCARD_LUMEN_RECOMMENDATION_USE_CASE)
    private readonly _discardLumenRecommendationUseCase: IDiscardLumenRecommendationUseCase,
  ) {}

  @Put(API_ENDPOINTS.LUMEN.TOGGLE)
  public async toggleLumen(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ToggleUserLumenDto,
  ): Promise<ApiResponse<ToggleUserLumenResponseDto>> {
    const result = await this._toggleUserLumenUseCase.execute(req.user.userId, dto);
    const message = result.lumenEnabled ? RESPONSE_MESSAGES.LUMEN.ENABLED : RESPONSE_MESSAGES.LUMEN.DISABLED;
    return ApiResponseHelper.success(message, result);
  }

  @Get(API_ENDPOINTS.LUMEN.RECOMMENDATIONS)
  public async getRecommendations(
    @Req() req: AuthenticatedRequest,
    @Query() query: GetUserLumenFeedQueryDto,
  ): Promise<ApiResponse<UserLumenFeedResponseDto>> {
    const result = await this._getUserLumenFeedUseCase.execute(req.user.userId, query);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.LUMEN.RECOMMENDATIONS_FETCHED, result);
  }

  @Get(API_ENDPOINTS.LUMEN.RECOMMENDATION_BY_ID)
  public async getRecommendationDetail(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ApiResponse<UserLumenRecommendationDetailResponseDto>> {
    const result = await this._getUserLumenDetailUseCase.execute(req.user.userId, id);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.LUMEN.RECOMMENDATION_FETCHED, result);
  }

  @Post(API_ENDPOINTS.LUMEN.APPROVE)
  @HttpCode(HttpStatus.OK)
  public async approveRecommendation(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: ApproveLumenRecommendationDto,
  ): Promise<ApiResponse<ApproveLumenRecommendationResponseDto>> {
    const result = await this._approveLumenRecommendationUseCase.execute(req.user.userId, id, dto);
    const message = result.isMatch ? RESPONSE_MESSAGES.LUMEN.MUTUAL_MATCH : RESPONSE_MESSAGES.LUMEN.APPROVED_AND_SENT;
    return ApiResponseHelper.success(message, result);
  }

  @Post(API_ENDPOINTS.LUMEN.DISCARD)
  @HttpCode(HttpStatus.OK)
  public async discardRecommendation(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
  ): Promise<ApiResponse<DiscardLumenRecommendationResponseDto>> {
    const result = await this._discardLumenRecommendationUseCase.execute(req.user.userId, id);
    return ApiResponseHelper.success(RESPONSE_MESSAGES.LUMEN.DISCARDED, result);
  }
}
