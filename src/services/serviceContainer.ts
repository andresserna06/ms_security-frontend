import { RoleService } from "./roleService";
import { PermissionService } from "./permissionService";
import { UserRoleService } from "./userRoleService";
import { UserService } from "./userService";
import { ProfileService } from "./profileService";
import { PlayerService } from "./playerService";
import { SkillService } from "./skillService";
import { PlayerSkillService } from "./playerSkillService";
import { TeamService } from "./teamService";
import { PlayerContractService } from "./playerContractService";
import { PlayerProfileService } from "./playerProfileService";
import { MatchResultService } from "./matchResultService";
import { TournamentService } from "./tournamentService";
import { SportService } from "./sportService";
import { TeamSportService } from "./teamSportService";
import { RegistrationService } from "./registrationService";
import { PhaseService } from "./phaseService";
import { GroupService } from "./groupService";
import { FinalPhaseService } from "./finalPhaseService";
import { MatchService } from "./matchService";
import { VenueService } from "./venueService";
import { SeatingZoneService } from "./seatingZoneService";
import { PaymentMethodService } from "./paymentMethodService";
import { FanPaymentMethodService } from "./fanPaymentMethodService";
import { FanService } from "./fanService";
import { TicketService } from "./ticketService";
import { TournamentVenueService } from "./tournamentVenueService";
import { FanTeamService } from "./fanTeamService";
import { MatchTrackingService } from "./matchTrackingService";
import { BallService } from "./ballService";
import { ChatService } from "./chatService";
import { BetService } from "./betService";
import { GoogleOAuthProviderService } from "./googleOAuthProviderService";
import { AzureOAuthProviderService } from "./azureOAuthProviderService";
import { GithubOAuthProviderService } from "./githubOAuthProviderService";
import { AuthService } from "./authService";

const googleOAuthProvider = new GoogleOAuthProviderService();
const azureOAuthProvider = new AzureOAuthProviderService();
const githubOAuthProvider = new GithubOAuthProviderService();

export const serviceContainer = {
  googleOAuthProvider,
  azureOAuthProvider,
  githubOAuthProvider,
  authService: new AuthService([
    googleOAuthProvider,
    azureOAuthProvider,
    githubOAuthProvider,
  ]),
  roleService: new RoleService(),
  permissionService: new PermissionService(),
  userRoleService: new UserRoleService(),
  userService: new UserService(),
  profileService: new ProfileService(),
  playerService: new PlayerService(),
  skillService: new SkillService(),
  playerSkillService: new PlayerSkillService(),
  teamService: new TeamService(),
  playerContractService: new PlayerContractService(),
  playerProfileService: new PlayerProfileService(),
  matchResultService: new MatchResultService(),
  tournamentService: new TournamentService(),
  sportService: new SportService(),
  teamSportService: new TeamSportService(),
  registrationService: new RegistrationService(),
  phaseService: new PhaseService(),
  groupService: new GroupService(),
  finalPhaseService: new FinalPhaseService(),
  matchService: new MatchService(),
  venueService: new VenueService(),
  seatingZoneService: new SeatingZoneService(),
  paymentMethodService: new PaymentMethodService(),
  fanPaymentMethodService: new FanPaymentMethodService(),
  fanService: new FanService(),
  ticketService: new TicketService(),
  tournamentVenueService: new TournamentVenueService(),
  fanTeamService: new FanTeamService(),
  matchTrackingService: new MatchTrackingService(),
  ballService: new BallService(),
  chatService: new ChatService(),
  betService: new BetService(),
};

export type ServiceContainer = typeof serviceContainer;
