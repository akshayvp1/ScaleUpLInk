import container from "../../config/container";
import { isUserActive } from "../../middlewares/checkUserStatus";
import AuthService from "../../services/entrepreneur/authService";
import InvestorService from "../../services/investor/investorService";
import AdminAuthService from "../../services/admin/adminAuthService";

/** Services the /shared routers need for account-status checks. */
export const authService = container.resolve(AuthService);
export const investorService = container.resolve(InvestorService);
export const adminAuthService = container.resolve(AdminAuthService);

/** Active-account gate, built once and reused across all /shared routes. */
export const activeCheck = isUserActive(authService, investorService);
