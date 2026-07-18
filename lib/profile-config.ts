import { z } from "zod";

/** Live journey-map location sharing. `sharing` is the owner kill-switch. */
export const trackingSchema = z.object({
  sharing: z.boolean().default(true),
});

/**
 * The persisted profile config (singleton `profile` row). Only `tracking` is
 * read today; the old customizable-Home fields may linger in stored JSON, so
 * the object is loose to keep unknown keys intact across re-saves.
 */
export const profileConfigSchema = z.looseObject({
  tracking: trackingSchema.default(trackingSchema.parse({})),
});

export type ProfileConfig = z.infer<typeof profileConfigSchema>;
export type TrackingConfig = z.infer<typeof trackingSchema>;

export function defaultProfileConfig(): ProfileConfig {
  return profileConfigSchema.parse({});
}
