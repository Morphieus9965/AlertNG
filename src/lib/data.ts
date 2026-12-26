export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT, Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
];

export const AGENCIES = ['NAPTIP', 'Nigeria Police Force', 'NSCDC', 'DSS', 'State Emergency Management'];

export const RISK_COLORS: Record<string, string> = {
  critical: 'text-red-400 bg-red-500/10 border-red-500/30',
  high: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
  moderate: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
};

export const CHANNELS = ['sms', 'ussd', 'radio', 'push'] as const;
