# Share a BathSafe hub

Use one updated deployment for both accounts and the Pi. Wi-Fi membership grants no access. Configure Google OAuth for that origin and use durable shared storage and scheduling before relying on cross-device sync. The local Vercel fallback can lose data between instances and cannot guarantee background timers.

1. Sign in as the owner of the paired Pi. Finish any open timers on both accounts.
2. In the hardware panel under **Household access**, select the hub and enter the other person's Google sign-in email. Select **Create invitation** and send the code privately. Only the latest code works for 15 minutes. Never send the device secret.
3. The other person signs in with their own Google account and pastes the code under **Join shared hub**. Each person adds and confirms their own contacts. Only the owner controls hardware settings.
4. Entry starts a 15-minute owner timer. A member can start their own timer before entry. A clean exit shows “I’m done”. After an alert, confirm manually. Door events are visible to both people. Only one timer can hold the shared hub. Before entry, idle sensor events are logged without contacting anyone. While the timer is active or in grace, sound uses its holder's opted-in email contacts. Temperature and CO use the existing escalation rules.
5. Verify with consenting test contacts and emergency fallback disabled. Trigger one sound event per account in separate sessions and check delivery in the intended inbox. Check delivery separately from the dashboard event. CO tests can trigger real notifications. This prototype has no CO sensor and provides no assurance of air safety.
6. **Stop sharing** or **Leave shared hub** ends access immediately. Finish any running timer separately. The hub resumes single-owner routing.
