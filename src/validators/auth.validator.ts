import { z } from 'zod';

export const loginInputSchema = z.object({
  username: z.string().trim().min(3).max(80),
  password: z.string().min(8).max(128),
  totpCode: z.string().trim().length(6).regex(/^\d{6}$/).optional(),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const changePasswordInputSchema = z.object({
  currentPassword: z.string().min(8).max(128),
  newPassword: z
    .string()
    .min(12, 'كلمة المرور الجديدة يجب أن لا تقل عن 12 حرفاً')
    .max(128)
    .regex(/[A-Z]/, 'يجب أن تحتوي على حرف كبير واحد على الأقل')
    .regex(/[a-z]/, 'يجب أن تحتوي على حرف صغير واحد على الأقل')
    .regex(/\d/, 'يجب أن تحتوي على رقم واحد على الأقل'),
});

export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;

export const updateSettingInputSchema = z.object({
  key: z.string().trim().min(3).max(120),
  value: z.unknown(),
  category: z.string().trim().min(2).max(60),
  description: z.string().max(500).optional(),
});

export type UpdateSettingInput = z.infer<typeof updateSettingInputSchema>;
