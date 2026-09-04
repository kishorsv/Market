/**
 * Real-Time Price Alerting & Browser Notification Utilities for NEXORA AI
 */

export function isNotificationSupported(): boolean {
  try {
    return typeof window !== 'undefined' && 'Notification' in window;
  } catch (e) {
    return false;
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return Notification.permission;
  } catch (e) {
    return 'unsupported';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch (err) {
    console.warn('Notification.requestPermission failed:', err);
    try {
      return Notification.permission;
    } catch {
      return 'denied';
    }
  }
}

export function triggerBrowserNotification(
  title: string,
  options?: NotificationOptions & { onClickUrl?: string }
): boolean {
  if (!isNotificationSupported()) {
    return false;
  }

  try {
    if (Notification.permission !== 'granted') {
      return false;
    }

    const notification = new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: options?.tag || `nexora-alert-${Date.now()}`,
      ...options,
    });

    notification.onclick = () => {
      try {
        window.focus();
      } catch (e) {}
      notification.close();
    };

    // Auto-close after 8 seconds
    setTimeout(() => {
      try {
        notification.close();
      } catch (e) {}
    }, 8000);

    return true;
  } catch (err) {
    console.warn('Unable to show browser notification (possibly blocked by iframe/sandbox):', err);
    return false;
  }
}

/**
 * High-precision institutional audio ping for price threshold breaches
 */
export function playAlertChime(type: 'bull' | 'bear' | 'neutral' = 'neutral') {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;

    if (type === 'bull') {
      // Ascending major chime (upward target hit)
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.1); // E5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.2); // G5
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.35); // C6
    } else if (type === 'bear') {
      // Descending warning chime (downward support breach)
      osc.frequency.setValueAtTime(783.99, now); // G5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.24); // C5
      osc.frequency.exponentialRampToValueAtTime(392.0, now + 0.38); // G4
    } else {
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.2); // A5
    }

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.52);
  } catch (e) {
    // Audio may be muted or blocked before user interaction
  }
}
