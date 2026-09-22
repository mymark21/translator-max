'use client';

import React, { useState, useEffect } from 'react';
import { X, Shield, Heart } from 'lucide-react';
import { useSubscription } from '../contexts/SubscriptionContext';

interface AdBlockDetectorProps {
  className?: string;
}

export default function AdBlockDetector({ className = '' }: AdBlockDetectorProps) {
  const { isPro } = useSubscription();
  const [isAdBlockDetected, setIsAdBlockDetected] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

  useEffect(() => {
    // Pro members never need the ad-blocker nag.
    if (isPro) return;

    // Check if we should do a fast recheck after user-confirmed reload
    const fastRecheckFlag = sessionStorage.getItem('adblock-fast-recheck') === 'true';
    if (fastRecheckFlag) {
      // Consume the flag so it's only used once
      sessionStorage.removeItem('adblock-fast-recheck');
    }

    const detectAdBlock = async () => {
      try {
        // Skip detection for search engine crawlers
        const userAgent = navigator.userAgent.toLowerCase();
        const isBot = /bot|crawler|spider|crawling|googlebot|bingbot|yandex|baidu/i.test(userAgent);
        
        if (isBot) {
          return;
        }

        // Early verification: if Google Ads script is loaded, consider AdBlock disabled
        // Many blockers prevent this variable; presence is a strong OK signal
        if ((window as any).adsbygoogle && Array.isArray((window as any).adsbygoogle)) {
          sessionStorage.setItem('adblock-disabled-verified', 'true');
          return;
        }

        // Enhanced Multi-Method AdBlock Detection with Mobile Support
        let elementBlockedCount = 0;
        let scriptBlockedCount = 0;
        const isMobile = window.innerWidth <= 768 || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        // Method 1: Multiple fake ad elements with different targeting patterns
        // Add mobile-specific ad patterns
        const testElements = [
          { className: 'adsbox adsbygoogle advertisement banner-ad', id: 'ad-test-1' },
          { className: 'google-ad doubleclick-ad', id: 'ad-test-2' },
          { className: 'text-ad sidebar-ad', id: 'ad-test-3' },
          ...(isMobile ? [
            { className: 'mobile-ad responsive-ad', id: 'mobile-ad-test-1' },
            { className: 'amp-ad native-ad', id: 'mobile-ad-test-2' }
          ] : [])
        ];

        testElements.forEach((config, index) => {
          const adElement = document.createElement('div');
          adElement.innerHTML = '&nbsp;';
          adElement.className = config.className;
          adElement.id = config.id;
          adElement.setAttribute('data-ad-client', 'test');
          adElement.setAttribute('data-ad-slot', 'test');
          adElement.style.position = 'absolute';
          adElement.style.left = '-9999px';
          adElement.style.height = '1px';
          adElement.style.width = '1px';
          adElement.style.zIndex = '-1';
          document.body.appendChild(adElement);

          setTimeout(() => {
            const isBlocked = adElement.offsetHeight === 0 || 
                             adElement.offsetWidth === 0 ||
                             window.getComputedStyle(adElement).display === 'none' ||
                             window.getComputedStyle(adElement).visibility === 'hidden' ||
                             window.getComputedStyle(adElement).opacity === '0';
            
            if (document.body.contains(adElement)) {
              document.body.removeChild(adElement);
            }
            
            if (isBlocked) {
              elementBlockedCount++;
            }

            // Check if this is the last element test
            if (index === testElements.length - 1) {
              setTimeout(() => checkDetectionResults(), 200);
            }
          }, 150 + index * 50);
        });

        // Method 2: Try to fetch common ad scripts
        const adScripts = [
          'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',
          'https://www.googletagservices.com/tag/js/gpt.js'
        ];

        adScripts.forEach((scriptSrc, index) => {
          const testScript = document.createElement('script');
          testScript.src = scriptSrc + '?_t=' + Date.now();
          testScript.style.display = 'none';
          
          testScript.onerror = () => {
            scriptBlockedCount++;
            if (document.head.contains(testScript)) {
              document.head.removeChild(testScript);
            }
          };

          testScript.onload = () => {
            if (document.head.contains(testScript)) {
              document.head.removeChild(testScript);
            }
          };
          
          document.head.appendChild(testScript);
          
          // Clean up after timeout
          setTimeout(() => {
            if (document.head.contains(testScript)) {
              document.head.removeChild(testScript);
            }
          }, 2000);
        });

        // Secondary verification to reduce false positives
        const secondaryVerify = (): Promise<boolean> => {
          return new Promise((resolve) => {
            let s = 0, e = 0;

            // quick element check across multiple common ad selectors
            const verificationElements = [
              { className: 'adsbox adsbygoogle', id: 'verify-ad-test-1' },
              { className: 'advertisement banner-ad', id: 'verify-ad-test-2' },
              { className: 'google-ad text-ad', id: 'verify-ad-test-3' }
            ];

            verificationElements.forEach((config, index) => {
              const el = document.createElement('div');
              el.className = config.className;
              el.id = config.id;
              el.style.position = 'absolute';
              el.style.left = '-9999px';
              el.style.height = '1px';
              el.style.width = '1px';
              document.body.appendChild(el);

              setTimeout(() => {
                const blocked = el.offsetHeight === 0 ||
                  el.offsetWidth === 0 ||
                  window.getComputedStyle(el).display === 'none' ||
                  window.getComputedStyle(el).visibility === 'hidden';
                if (document.body.contains(el)) document.body.removeChild(el);
                if (blocked) e++;
              }, 150 + index * 40);
            });

            // quick script check
            const sEl = document.createElement('script');
            sEl.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?_v=' + Date.now();
            sEl.onerror = () => { s++; if (document.head.contains(sEl)) document.head.removeChild(sEl); };
            sEl.onload = () => { if (document.head.contains(sEl)) document.head.removeChild(sEl); };
            document.head.appendChild(sEl);

            setTimeout(() => {
              resolve(s >= 1 && e >= 2);
            }, 1200);
          });
        };

        const checkDetectionResults = () => {
          // Use only high-confidence signals. Network failures are too noisy on
          // privacy-focused browsers and restrictive networks, so we ignore them.
          const requiredBlockedElements = isMobile ? 3 : 2;
          const comboHit = scriptBlockedCount >= 1 && elementBlockedCount >= requiredBlockedElements;
          
          if (comboHit) {
            const verifyDelay = fastRecheckFlag ? 800 : 2000;
            setTimeout(() => {
              secondaryVerify().then((confirmed) => {
                if (confirmed) {
                  setIsAdBlockDetected(true);
                  const delay = fastRecheckFlag ? 1500 : (isMobile ? 18000 : 15000);
                  setTimeout(() => setShowModal(true), delay);
                }
              });
            }, verifyDelay);
          }
        };
        
        // Final check after all methods complete
        setTimeout(checkDetectionResults, fastRecheckFlag ? 1000 : 3000);

      } catch (error) {
        console.log('AdBlock detection error:', error);
      }
    };

    // Check if AdBlock has been verified as disabled in this session
    const isAdBlockVerifiedDisabled = sessionStorage.getItem('adblock-disabled-verified');

    // Global snooze window
    const now = Date.now();
    const snoozeRaw = sessionStorage.getItem('adblock-modal-snooze-until');
    let isSnoozed = false;
    if (snoozeRaw) {
      const until = parseInt(snoozeRaw, 10);
      if (!isNaN(until)) {
        if (now < until) {
          isSnoozed = true;
        } else {
          sessionStorage.removeItem('adblock-modal-snooze-until');
        }
      }
    }

    // Per-page dismissal cooldown
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    const dismissedRaw = sessionStorage.getItem(currentPageKey);
    let dismissedWithinCooldown = false;
    if (dismissedRaw) {
      const ts = parseInt(dismissedRaw, 10);
      if (!isNaN(ts)) {
        if (now - ts < DISMISS_COOLDOWN_MS) {
          dismissedWithinCooldown = true;
        } else {
          sessionStorage.removeItem(currentPageKey);
        }
      } else {
        // Backward compatibility: previous boolean value, treat as no cooldown
        sessionStorage.removeItem(currentPageKey);
      }
    }

    const shouldDetect = !isAdBlockVerifiedDisabled && (fastRecheckFlag || (!dismissedWithinCooldown && !isSnoozed));
    if (shouldDetect) {
      // Fast path: after user-confirmed reload, start detection immediately
      const startDelay = fastRecheckFlag ? 0 : 10000;
      setTimeout(() => {
        detectAdBlock();
      }, startDelay);
    }
  }, [isPro]);

  const handleDismiss = () => {
    setShowModal(false);
    setDismissed(true);
    // Dismiss for current page and add a global snooze to avoid frequent prompts.
    const now = Date.now();
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    sessionStorage.setItem(currentPageKey, String(now));
    sessionStorage.setItem('adblock-modal-snooze-until', String(now + DISMISS_COOLDOWN_MS));
  };

  const handleUserConfirm = () => {
    // Reload the page to let ads load if AdBlock is disabled
    try {
      // Mark a fast recheck so detection runs quickly post-reload
      sessionStorage.setItem('adblock-fast-recheck', 'true');
      window.location.reload();
    } catch (e) {
      // Fallback: close modal if reload fails
      setIsAdBlockDetected(false);
      setShowModal(false);
      setDismissed(true);
    }
  };

  if (isPro || !isAdBlockDetected || !showModal || dismissed) {
    return null;
  }

  return (
    <>
      <style>
        {`
          @keyframes fadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
          }
          .animate-fadeIn {
            animation: fadeIn 0.3s ease-out forwards;
          }
        `}
      </style>
      <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
        <div className="bg-white rounded-2xl shadow-2xl w-[90%] max-w-md text-center p-6 space-y-4 animate-fadeIn">
          <div className="flex justify-center">
            <div className="bg-blue-600 p-3 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6l4 2m5 4V6a2 2 0 00-2-2H5a2 2 0 00-2 2v16l9-4 9 4z" />
              </svg>
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-800">Ad Blocker Detected</h2>
          <p className="text-gray-600 text-sm">
            It looks like you're using an ad blocker.<br />
            To support this free translation service, showing ads for this site helps.
          </p>

          <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600">
            If this was a false positive or you prefer not to change anything, you can keep using the site normally.
          </div>

          <div className="space-y-2">
            <button
              onClick={handleUserConfirm}
              className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 transition"
            >
              🔄 I've disabled AdBlock — Check again
            </button>
            <button
              onClick={handleDismiss}
              className="w-full border border-gray-300 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-50 transition"
            >
              Continue without disabling
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-4">
            Thanks for helping keep Translator Max available for everyone.
          </p>
        </div>
      </div>
    </>
  );
}
