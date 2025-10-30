'use client';

import React, { useState, useEffect } from 'react';
import { X, Shield, Heart } from 'lucide-react';

interface AdBlockDetectorProps {
  className?: string;
}

export default function AdBlockDetector({ className = '' }: AdBlockDetectorProps) {
  const [isAdBlockDetected, setIsAdBlockDetected] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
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
        let detectionResults = 0; // legacy aggregate
        let elementBlockedCount = 0;
        let scriptBlockedCount = 0;
        let networkBlockedCount = 0;
        const totalMethods = 4;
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
              detectionResults++;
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
            detectionResults++;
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

        // Method 3: Check for blocked network requests patterns
        const checkNetworkBlocking = () => {
          try {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', 'https://doubleclick.net/favicon.ico', true);
            xhr.timeout = 1000;
            xhr.onreadystatechange = () => {
              if (xhr.readyState === 4 && xhr.status === 0) {
                detectionResults++;
                networkBlockedCount++;
              }
            };
            xhr.onerror = () => {
              detectionResults++;
              networkBlockedCount++;
            };
            xhr.send();
          } catch (e) {
            detectionResults++;
            networkBlockedCount++;
          }
        };

        // Secondary verification to reduce false positives
        const secondaryVerify = (): Promise<boolean> => {
          return new Promise((resolve) => {
            let s = 0, e = 0, n = 0;

            // quick element check
            const el = document.createElement('div');
            el.className = 'adsbox adsbygoogle';
            el.style.position = 'absolute';
            el.style.left = '-9999px';
            el.style.height = '1px';
            el.style.width = '1px';
            document.body.appendChild(el);
            setTimeout(() => {
              const blocked = el.offsetHeight === 0 || el.offsetWidth === 0 || window.getComputedStyle(el).display === 'none';
              if (document.body.contains(el)) document.body.removeChild(el);
              if (blocked) e++;
            }, 150);

            // quick script check
            const sEl = document.createElement('script');
            sEl.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?_v=' + Date.now();
            sEl.onerror = () => { s++; if (document.head.contains(sEl)) document.head.removeChild(sEl); };
            sEl.onload = () => { if (document.head.contains(sEl)) document.head.removeChild(sEl); };
            document.head.appendChild(sEl);

            // quick network check
            try {
              const xhr = new XMLHttpRequest();
              xhr.open('GET', 'https://doubleclick.net/favicon.ico', true);
              xhr.timeout = 800;
              xhr.onreadystatechange = () => {
                if (xhr.readyState === 4 && xhr.status === 0) n++;
              };
              xhr.onerror = () => { n++; };
              xhr.send();
            } catch (err) {
              n++;
            }

            setTimeout(() => {
              const combo = (s >= 1) && (e >= 1 || n >= 1);
              const aggregate = (s + e + n) >= 2; // stricter than single signal
              resolve(combo || aggregate);
            }, 1200);
          });
        };

        const checkDetectionResults = () => {
          // Reduce false positives: require script blocking + (element or network),
          // otherwise fall back to a higher aggregate threshold.
          const aggregateThreshold = isMobile ? 3 : 3;
          const comboHit = (scriptBlockedCount >= 1) && (elementBlockedCount >= 1 || networkBlockedCount >= 1);
          
          if (comboHit || detectionResults >= aggregateThreshold) {
            const verifyDelay = fastRecheckFlag ? 800 : 2000;
            setTimeout(() => {
              secondaryVerify().then((confirmed) => {
                if (confirmed) {
                  setIsAdBlockDetected(true);
                  const delay = fastRecheckFlag ? 1500 : (isMobile ? 14000 : 12000);
                  setTimeout(() => setShowModal(true), delay);
                }
              });
            }, verifyDelay);
          }
        };

        // Execute network blocking check
        setTimeout(checkNetworkBlocking, 300);
        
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

    // Per-page dismissal cooldown (1 hour)
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    const dismissedRaw = sessionStorage.getItem(currentPageKey);
    let dismissedWithinCooldown = false;
    if (dismissedRaw) {
      const ts = parseInt(dismissedRaw, 10);
      if (!isNaN(ts)) {
        if (now - ts < 60 * 60 * 1000) {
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
  }, []);

  const handleDismiss = () => {
    setShowModal(false);
    setDismissed(true);
    // Dismiss for current page for 1 hour and add global snooze for 1 hour
    const now = Date.now();
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    sessionStorage.setItem(currentPageKey, String(now));
    sessionStorage.setItem('adblock-modal-snooze-until', String(now + 60 * 60 * 1000));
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

  if (!isAdBlockDetected || !showModal || dismissed) {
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
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 p-3 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6l4 2m5 4V6a2 2 0 00-2-2H5a2 2 0 00-2 2v16l9-4 9 4z" />
              </svg>
            </div>
          </div>

          <h2 className="text-xl font-bold text-gray-800">Ad Blocker Detected</h2>
          <p className="text-gray-600 text-sm">
            It looks like you're using an ad blocker.<br />
            To keep our free translation service running, we rely on small, relevant ads.
          </p>

          <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-600">
            Please disable your ad blocker for this site, then click below to continue.
          </div>

          <div className="space-y-2">
            <button
              onClick={handleUserConfirm}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-medium py-2 rounded-lg hover:opacity-90 transition"
            >
              🔄 I've disabled AdBlock — Check again
            </button>
            <button
              onClick={handleDismiss}
              className="w-full border border-gray-300 text-gray-700 font-medium py-2 rounded-lg hover:bg-gray-50 transition"
            >
              🚀 Continue without disabling (limited experience)
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-4">
            Thank you for supporting free AI translation tools! 🙏
          </p>
        </div>
      </div>
    </>
  );
}
