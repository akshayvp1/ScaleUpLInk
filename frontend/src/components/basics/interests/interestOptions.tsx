import type { ReactNode } from "react";
import {
  FaChartLine,
  FaHandshake,
  FaBullhorn,
  FaRocket,
  FaChartPie,
  FaUsers,
  FaLightbulb,
  FaCog,
  FaSearch,
  FaBuilding,
} from "react-icons/fa";

export interface ProfessionalInterestOption {
  id: string;
  label: string;
  icon: ReactNode;
}

export const professionalInterests: ProfessionalInterestOption[] = [
  { id: "startup_investments", label: "Startup Investments", icon: <FaChartLine size={20} /> },
  { id: "funding_fundraising", label: "Funding and Fundraising", icon: <FaHandshake size={20} /> },
  { id: "business_networking", label: "Business Networking", icon: <FaUsers size={20} /> },
  { id: "startup_growth", label: "Startup Growth", icon: <FaRocket size={20} /> },
  { id: "venture_capital", label: "Venture Capital", icon: <FaChartPie size={20} /> },
  { id: "mentorship", label: "Mentorship", icon: <FaLightbulb size={20} /> },
  { id: "technology_innovation", label: "Technology and Innovation", icon: <FaCog size={20} /> },
  { id: "business_strategy", label: "Business Strategy", icon: <FaBullhorn size={20} /> },
  { id: "market_research", label: "Market Research", icon: <FaSearch size={20} /> },
  { id: "business_partnerships", label: "Business Partnerships", icon: <FaBuilding size={20} /> },
];
