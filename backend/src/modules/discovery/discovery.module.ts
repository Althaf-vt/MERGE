import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { UserModule } from "../users/users.module";
import { ConnectionsModule } from "../connections/connections.module";
import { BillingModule } from "../billing/billing.module";
import { DiscoveryController } from "./presentation/controllers/discovery.controller";
import { DISCOVERY_REPOSITORY } from "./domain/interfaces/discovery-repository.interface";
import { DiscoveryRepository } from "./infrastructure/persistence/mongo-discovery.repository";
import { DISCOVERY_PASS_REPOSITORY } from "./domain/interfaces/discovery-pass-repository.interface";
import { DiscoveryPassRepository } from "./infrastructure/persistence/mongo-discovery-pass.repository";
import { GET_RECOMMENDATIONS_USE_CASE } from "./application/interfaces/get-recommendations.use-case.interface";
import { GetRecommendationsUseCase } from "./application/use-cases/get-recommendations.use-case";
import { GET_CANDIDATE_PROFILE_USE_CASE } from "./application/interfaces/get-candidate-profile.use-case.interface";
import { GetCandidateProfileUseCase } from "./application/use-cases/get-candidate-profile.use-case";
import { PASS_CANDIDATE_USE_CASE } from "./application/interfaces/pass-candidate.use-case.interface";
import { PassCandidateUseCase } from "./application/use-cases/pass-candidate.use-case";
import { DiscoveryPassSchema, DiscoveryPassSchemaClass } from "./infrastructure/persistence/discovery-pass.schema";

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: DiscoveryPassSchemaClass.name, schema: DiscoveryPassSchema },
        ]),
        UserModule,
        ConnectionsModule,
        BillingModule,
    ],
    controllers: [DiscoveryController],
    providers: [
        { provide: DISCOVERY_REPOSITORY, useClass: DiscoveryRepository },
        { provide: DISCOVERY_PASS_REPOSITORY, useClass: DiscoveryPassRepository },
        { provide: GET_RECOMMENDATIONS_USE_CASE, useClass: GetRecommendationsUseCase },
        { provide: GET_CANDIDATE_PROFILE_USE_CASE, useClass: GetCandidateProfileUseCase },
        { provide: PASS_CANDIDATE_USE_CASE, useClass: PassCandidateUseCase },
    ],
    exports: [],
})
export class DiscoveryModule { }
