import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { API_ENDPOINTS } from "../../../../shared/presentation/constants/api-endpoints.constant";
import { JwtAuthGuard } from "../../../../shared/infrastructure/security/guards/jwt-auth.guard";
import { UserSessionGuard } from "../../../../shared/infrastructure/security/guards/user-session.guard";
import { GET_RECOMMENDATIONS_USE_CASE, IGetRecommendationsUseCase } from "../../application/interfaces/get-recommendations.use-case.interface";
import { GET_CANDIDATE_PROFILE_USE_CASE, IGetCandidateProfileUseCase } from "../../application/interfaces/get-candidate-profile.use-case.interface";
import { PASS_CANDIDATE_USE_CASE, IPassCandidateUseCase } from "../../application/interfaces/pass-candidate.use-case.interface";
import { DiscoveryCandidateProfileDto, DiscoveryRecommendationDto, GetRecommendationsQueryDto, PassCandidateDto } from "../../application/dtos/discovery.dto";
import { AuthenticatedRequest } from "../../../../shared/infrastructure/security/interfaces/authenticated-request.interface";
import { ApiResponse } from "../../../../shared/presentation/interfaces/api-response.interface";
import { RESPONSE_MESSAGES } from "../../../../shared/presentation/constants/response-messages.constant";
import { ApiResponseHelper } from "../../../../shared/presentation/utils/api-response.helper";

@Controller(API_ENDPOINTS.DISCOVERY.BASE)
@UseGuards(JwtAuthGuard, UserSessionGuard)
export class DiscoveryController {
    constructor(
        @Inject(GET_RECOMMENDATIONS_USE_CASE) private readonly _getRecommendationsUseCase: IGetRecommendationsUseCase,
        @Inject(GET_CANDIDATE_PROFILE_USE_CASE) private readonly _getCandidateProfileUseCase: IGetCandidateProfileUseCase,
        @Inject(PASS_CANDIDATE_USE_CASE) private readonly _passCandidateUseCase: IPassCandidateUseCase,
    ) { }

    @Get(API_ENDPOINTS.DISCOVERY.RECOMMENDATIONS)
    @HttpCode(HttpStatus.OK)
    async getRecommendation(
        @Query() query: GetRecommendationsQueryDto,
        @Req() req: AuthenticatedRequest
    ): Promise<ApiResponse<DiscoveryRecommendationDto[]>> {
        const result = await this._getRecommendationsUseCase.execute(req.user.userId, query);

        return ApiResponseHelper.success(
            RESPONSE_MESSAGES.DISCOVERY.RECOMMENDATIONS_FETCHED,
            result.data,
            {
                total: result.total,
                page: result.page,
                limit: result.limit,
                hasMore: result.hasMore,
            }
        );
    }

    @Get(API_ENDPOINTS.DISCOVERY.CANDIDATE_BY_ID)
    @HttpCode(HttpStatus.OK)
    async getCandidateProfile(
        @Param('candidateId') candidateId: string,
        @Req() req: AuthenticatedRequest
    ): Promise<ApiResponse<DiscoveryCandidateProfileDto>> {
        const data = await this._getCandidateProfileUseCase.execute(req.user.userId, candidateId);

        return ApiResponseHelper.success(
            RESPONSE_MESSAGES.DISCOVERY.CANDIDATE_PROFILE_FETCHED,
            data,
        );
    }

    @Post(API_ENDPOINTS.DISCOVERY.PASS)
    @HttpCode(HttpStatus.OK)
    async passCandidate(
        @Body() dto: PassCandidateDto,
        @Req() req: AuthenticatedRequest
    ): Promise<ApiResponse<void>> {
        await this._passCandidateUseCase.execute(req.user.userId, dto);

        return ApiResponseHelper.success(RESPONSE_MESSAGES.DISCOVERY.CANDIDATE_PASSED);
    }
}