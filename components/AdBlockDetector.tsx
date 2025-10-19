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
    const detectAdBlock = async () => {
      try {
        // Skip detection for search engine crawlers
        const userAgent = navigator.userAgent.toLowerCase();
        const isBot = /bot|crawler|spider|crawling|googlebot|bingbot|yandex|baidu/i.test(userAgent);
        
        if (isBot) {
          return;
        }

        // Enhanced Multi-Method AdBlock Detection with Mobile Support
        let detectionResults = 0;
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
              }
            };
            xhr.onerror = () => {
              detectionResults++;
            };
            xhr.send();
          } catch (e) {
            detectionResults++;
          }
        };

        const checkDetectionResults = () => {
          // Adjust threshold for mobile devices (more lenient due to different ad blocking behavior)
          const threshold = isMobile ? 2 : 2;
          
          if (detectionResults >= threshold) {
            setIsAdBlockDetected(true);
            // Show modal after 10+ seconds to not impact initial user experience
            // Slightly longer delay on mobile for better UX
            const delay = isMobile ? 14000 : 12000;
            setTimeout(() => setShowModal(true), delay);
          }
        };

        // Execute network blocking check
        setTimeout(checkNetworkBlocking, 300);
        
        // Final check after all methods complete
        setTimeout(checkDetectionResults, 3000);

      } catch (error) {
        console.log('AdBlock detection error:', error);
      }
    };

    // Check if AdBlock has been verified as disabled in this session
    const isAdBlockVerifiedDisabled = sessionStorage.getItem('adblock-disabled-verified');
    
    // Check if user has dismissed the modal for current page only (using URL as key)
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    const hasBeenDismissedForCurrentPage = sessionStorage.getItem(currentPageKey);
    
    if (!isAdBlockVerifiedDisabled && !hasBeenDismissedForCurrentPage) {
      // Wait 10 seconds before starting detection to ensure good initial UX
      setTimeout(() => {
        detectAdBlock();
      }, 10000);
    }
  }, []);

  const handleDismiss = () => {
    setShowModal(false);
    setDismissed(true);
    // Only dismiss for current page, not globally - user will see modal again on new pages/refresh
    const currentPageKey = `adblock-modal-dismissed-${window.location.pathname}`;
    sessionStorage.setItem(currentPageKey, 'true');
  };

  const handleUserConfirm = () => {
    // Trust the user - gentleman's agreement
    setIsAdBlockDetected(false);
    setShowModal(false);
    setDismissed(true);
    // Mark as permanently resolved for this session
    sessionStorage.setItem('adblock-disabled-verified', 'true');
  };

  if (!isAdBlockDetected || !showModal || dismissed) {
    return null;
  }

  return (
    <>
      {/* Anti-AdBlock Bypass: Use non-standard class names and inline styles to avoid detection */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}
        data-component="user-notice"
      >
        {/* Modal with anti-detection styling and mobile optimization */}
        <div 
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            maxWidth: window.innerWidth <= 768 ? '90vw' : '520px',  // Narrower on desktop
            maxHeight: '85vh', // Prevent overflow on small screens
            width: '100%',
            margin: '0 16px',
            overflow: 'auto',  // Allow scrolling if content is too tall
            animation: 'fadeIn 0.3s ease-in-out'
          }}
          data-role="notice-content"
        >
          {/* Header with inline styles to prevent blocking */}
          <div 
            style={{
              background: 'linear-gradient(to right, #2563eb, #9333ea)',
              color: 'white',
              padding: window.innerWidth <= 768 ? '20px 16px' : '24px', // Responsive padding
              textAlign: 'center',
              position: 'relative'
            }}
          >
            <button
              onClick={handleDismiss}
              style={{
                position: 'absolute',
                top: window.innerWidth <= 768 ? '12px' : '16px',
                right: window.innerWidth <= 768 ? '12px' : '16px',
                color: 'rgba(255, 255, 255, 0.8)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: window.innerWidth <= 768 ? '20px' : '18px', // Larger touch target on mobile
                lineHeight: '1',
                padding: window.innerWidth <= 768 ? '8px' : '4px', // Larger touch area on mobile
                minWidth: window.innerWidth <= 768 ? '44px' : 'auto', // iOS touch target minimum
                minHeight: window.innerWidth <= 768 ? '44px' : 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = 'white'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.8)'}
              onTouchStart={(e) => (e.target as HTMLElement).style.color = 'white'} // Touch feedback
              onTouchEnd={(e) => (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.8)'}
            >
              ✕
            </button>
            <div style={{ 
              fontSize: window.innerWidth <= 768 ? '40px' : '48px', 
              marginBottom: '12px' 
            }}>🛡️</div>
            <h2 style={{ 
              fontSize: window.innerWidth <= 768 ? '18px' : '20px', 
              fontWeight: 'bold', 
              marginBottom: '8px', 
              margin: 0,
              lineHeight: '1.3' // Better readability on mobile
            }}>
              AdBlocker Detected
            </h2>
            <p style={{ 
              color: '#dbeafe', 
              fontSize: window.innerWidth <= 768 ? '13px' : '14px', 
              margin: 0,
              lineHeight: '1.4'
            }}>
              We detected that you are using an ad blocker
            </p>
          </div>

          {/* Content with inline styles to prevent blocking */}
          <div style={{ padding: window.innerWidth <= 768 ? '20px 16px' : '24px' }}>
            <div style={{ textAlign: 'center', marginBottom: window.innerWidth <= 768 ? '20px' : '24px' }}>
              <div style={{ 
                fontSize: window.innerWidth <= 768 ? '28px' : '32px', 
                marginBottom: '12px' 
              }}>❤️</div>
              <h3 style={{ 
                fontSize: window.innerWidth <= 768 ? '16px' : '18px', 
                fontWeight: '600', 
                color: '#1f2937', 
                marginBottom: '12px',
                margin: 0,
                lineHeight: '1.3'
              }}>
                Support Free Translation Tools
              </h3>
              <p style={{ 
                color: '#4b5563', 
                fontSize: window.innerWidth <= 768 ? '13px' : '14px', 
                lineHeight: '1.5', 
                marginBottom: '16px',
                margin: '0 0 16px 0'
              }}>
                Our AI translation service is completely free and depends on ad revenue to cover server costs and development. 
                Please disable your ad blocker for this site, then click the button below to continue.
              </p>
              
              <div style={{ 
                backgroundColor: '#fff3cd', 
                border: '1px solid #ffeaa7', 
                borderRadius: '8px', 
                padding: '12px', 
                marginBottom: '16px',
                fontSize: window.innerWidth <= 768 ? '12px' : '13px'
              }}>
                <p style={{ 
                  color: '#856404', 
                  fontWeight: '500',
                  margin: '0 0 8px 0',
                  fontSize: window.innerWidth <= 768 ? '12px' : '13px'
                }}>
                  📍 Common ad blockers detected:
                </p>
                <ul style={{ 
                  color: '#6c5ce7',
                  margin: 0, 
                  paddingLeft: '16px',
                  lineHeight: '1.4'
                }}>
                  <li>uBlock Origin</li>
                  <li>Adblock Plus</li>
                  <li>AdGuard</li>
                  <li>Ghostery</li>
                  <li>Privacy Badger</li>
                </ul>
              </div>
              <div style={{ 
                backgroundColor: '#eff6ff', 
                border: '1px solid #dbeafe', 
                borderRadius: '8px', 
                padding: '12px', 
                marginBottom: '16px' 
              }}>
                <p style={{ 
                  color: '#1e40af', 
                  fontSize: window.innerWidth <= 768 ? '11px' : '12px', 
                  fontWeight: '500',
                  margin: 0 
                }}>
                  ✨ We only show relevant, non-intrusive ads
                </p>
              </div>
            </div>

            {/* Action Buttons with inline styles and mobile optimization */}
            <div style={{ 
              display: 'flex', 
              flexDirection: 'column', 
              gap: window.innerWidth <= 768 ? '16px' : '12px' 
            }}>
              <button
                onClick={handleUserConfirm}
                style={{
                  width: '100%',
                  background: 'linear-gradient(to right, #2563eb, #9333ea)',
                  color: 'white',
                  padding: window.innerWidth <= 768 ? '16px 20px' : '12px 16px', // Larger touch target
                  borderRadius: '8px',
                  fontWeight: '600',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: window.innerWidth <= 768 ? '15px' : '14px',
                  transition: 'all 0.2s',
                  transform: 'scale(1)',
                  minHeight: window.innerWidth <= 768 ? '48px' : 'auto', // iOS minimum touch target
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.transform = 'scale(1.02)';
                  (e.target as HTMLElement).style.background = 'linear-gradient(to right, #1d4ed8, #7c3aed)';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.transform = 'scale(1)';
                  (e.target as HTMLElement).style.background = 'linear-gradient(to right, #2563eb, #9333ea)';
                }}
                onTouchStart={(e) => {
                  (e.target as HTMLElement).style.background = 'linear-gradient(to right, #1d4ed8, #7c3aed)';
                }}
                onTouchEnd={(e) => {
                  (e.target as HTMLElement).style.background = 'linear-gradient(to right, #2563eb, #9333ea)';
                }}
              >
                ✅ I Have Disabled AdBlocker
              </button>
              
              <button
                onClick={handleDismiss}
                style={{
                  width: '100%',
                  backgroundColor: '#f9fafb',
                  color: '#374151',
                  padding: window.innerWidth <= 768 ? '12px 20px' : '8px 16px',
                  borderRadius: '8px',
                  fontWeight: '500',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: window.innerWidth <= 768 ? '14px' : '14px',
                  transition: 'background-color 0.2s',
                  minHeight: window.innerWidth <= 768 ? '44px' : 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f3f4f6';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                }}
                onTouchStart={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f3f4f6';
                }}
                onTouchEnd={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                }}
              >
                Continue with AdBlocker (Not Recommended)
              </button>
            </div>

            {/* Footer Note */}
            <p style={{ 
              fontSize: '12px', 
              color: '#6b7280', 
              textAlign: 'center', 
              marginTop: '16px',
              margin: '16px 0 0 0'
            }}>
              Thank you for supporting free AI translation tools! 🙏
            </p>
          </div>
        </div>
      </div>
    </>
  );
}