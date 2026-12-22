export const CAPABILITY_STATUS = Object.freeze({
  ACTIVE: "active",
  DISABLED: "disabled"
});

export const CAPABILITIES = Object.freeze({
  basic_processing: Object.freeze({
    id: "basic_processing",
    name: "Basic Processing",
    status: CAPABILITY_STATUS.ACTIVE,
    requiresCredits: false
  }),

  ai_generation: Object.freeze({
    id: "ai_generation",
    name: "AI Generation",
    status: CAPABILITY_STATUS.ACTIVE,
    requiresCredits: true
  }),

  batch_processing: Object.freeze({
    id: "batch_processing",
    name: "Batch Processing",
    status: CAPABILITY_STATUS.ACTIVE,
    requiresCredits: false
  }),

  priority_queue: Object.freeze({
    id: "priority_queue",
    name: "Priority Queue",
    status: CAPABILITY_STATUS.ACTIVE,
    requiresCredits: false
  }),

  studio_workspace: Object.freeze({
    id: "studio_workspace",
    name: "Studio Workspace",
    status: CAPABILITY_STATUS.DISABLED,
    requiresCredits: false
  }),

  team_collaboration: Object.freeze({
    id: "team_collaboration",
    name: "Team Collaboration",
    status: CAPABILITY_STATUS.DISABLED,
    requiresCredits: false
  })
});

export function getCapability(capabilityId) {
  if (typeof capabilityId !== "string") return null;
  if (!Object.hasOwn(CAPABILITIES, capabilityId)) return null;
  return CAPABILITIES[capabilityId];
}

export function isKnownCapability(capabilityId) {
  return getCapability(capabilityId) !== null;
}
