import { DashboardNotification } from '../types';

/**
 * Intentionally empty by default so the UI never displays fabricated
 * mock notifications as live operational alerts.
 * Member 2 can populate live notifications via GET /notifications on AWS.
 */
export const INITIAL_NOTIFICATIONS: DashboardNotification[] = [];
