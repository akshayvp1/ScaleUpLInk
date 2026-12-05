import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import { AuthLayout } from "../auth/AuthLayout";
import { AuthHeader } from "../auth/AuthHeader";
import authService from "../../services/user/authService";
import { store } from "../../redux/app/store";
import { getErrorMessage } from "../../lib/apiError";
import { professionalInterests } from "./interests/interestOptions";
import { InterestTile } from "./interests/InterestTile";

export default function ProfessionalInterestsSelectionPage() {
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSelect = (interestId: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interestId) ? prev.filter((id) => id !== interestId) : [...prev, interestId]
    );
  };

  const handleContinue = async () => {
    if (selectedInterests.length === 0) {
      toast.error("Please select at least one interest");
      return;
    }

    const currentTempUser = store.getState().tempUser.tempUser;

    if (!currentTempUser?.email) {
      toast.error("User email not found. Please log in again.");
      return;
    }

    const selectedLabels = professionalInterests
      .filter((interest) => selectedInterests.includes(interest.id))
      .map((interest) => interest.label);

    if (!currentTempUser.profession) {
      toast.error("Please select your profession first.");
      return;
    }

    const data = {
      email: currentTempUser.email,
      profession: currentTempUser.profession,
      interest: selectedLabels,
    };

    try {
      setLoading(true);
      await authService.addInterests(data);
      toast.success("Interests saved successfully!");
      navigate("/home");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save interests"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout contentClassName="max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        <AuthHeader
          title="What are you interested in?"
          description="Select all that apply. This helps us personalize your experience."
        />

        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          role="group"
          aria-label="Professional interests"
        >
          {professionalInterests.map((interest) => (
            <InterestTile
              key={interest.id}
              interest={interest}
              selected={selectedInterests.includes(interest.id)}
              onToggle={handleSelect}
            />
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground text-sm">
            {selectedInterests.length} selected
          </p>
          <Button
            size="lg"
            className="w-full sm:w-auto sm:px-10"
            disabled={selectedInterests.length === 0}
            loading={loading}
            onClick={handleContinue}
          >
            Continue
          </Button>
        </div>
      </motion.div>
    </AuthLayout>
  );
}
