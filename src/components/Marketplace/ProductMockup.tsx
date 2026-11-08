"use client";

/**
 * ProductMockup — CSS/SVG visual system for digital product mockups
 * Cyber-Luxury aesthetic: layered worksheet pages, gold-foil accents, floating depth
 * No external images — pure CSS/SVG compositions
 */

import React from "react";

type MockupVariant =
  | "worksheet-fan"
  | "certificate-stack"
  | "page-stack"
  | "workbook-open"
  | "card-fan"
  | "minimal";

interface ProductMockupProps {
  variant?: MockupVariant;
  accentColor?: "violet" | "gold" | "cyan" | "amber";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  animated?: boolean;
  seed?: number;
}

export function ProductMockup({
  variant = "worksheet-fan",
  accentColor = "violet",
  size = "md",
  className = "",
  animated = true,
  seed = 0,
}: ProductMockupProps) {
  const sizeMap = {
    sm: "w-32 h-24",
    md: "w-48 h-36",
    lg: "w-64 h-48",
    xl: "w-80 h-60",
  };

  const accentMap = {
    violet: { primary: "#8B5CF6", glow: "rgba(139,92,246,", foil: "rgba(139,92,246,0.25)" },
    gold: { primary: "#D4AF37", glow: "rgba(212,175,55,", foil: "rgba(212,175,55,0.3)" },
    cyan: { primary: "#06B6D4", glow: "rgba(6,182,212,", foil: "rgba(6,182,212,0.25)" },
    amber: { primary: "#F59E0B", glow: "rgba(245,158,11,", foil: "rgba(245,158,11,0.3)" },
  };

  const accent = accentMap[accentColor];
  const r = (n: number) => Math.sin(seed * 1000 + n) * 10000 % 1;

  const containerStyle: React.CSSProperties = {
    width: size === "sm" ? 128 : size === "md" ? 192 : size === "lg" ? 256 : 320,
    height: size === "sm" ? 96 : size === "md" ? 144 : size === "lg" ? 192 : 240,
    position: "relative",
    transformStyle: "preserve-3d",
    perspective: 800,
    ...(animated && {
      animation: "mockup-float 6s ease-in-out infinite",
      animationDelay: `${r(1) * 2}s`,
    }),
  };

  const layerStyle = (index: number, total: number, rotationY: number, translateZ: number, translateX: number, opacity: number, blur: number): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    borderRadius: "12px",
    background: "linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 4px 24px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1), 0 0 0 1px rgba(255,255,255,0.05)",
    transform: `rotateY(${rotationY}deg) translateX(${translateX}px) translateZ(${translateZ}px)`,
    opacity,
    filter: `blur(${blur}px)`,
    transformStyle: "preserve-3d",
    backfaceVisibility: "hidden",
  });

  const innerContentStyle: React.CSSProperties = {
    position: "absolute",
    inset: "8px",
    borderRadius: "8px",
    background: "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 100%)",
    border: "1px solid rgba(255,255,255,0.05)",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06)",
    overflow: "hidden",
  };

  const renderVariant = () => {
    switch (variant) {
      case "worksheet-fan":
        return renderWorksheetFan();
      case "certificate-stack":
        return renderCertificateStack();
      case "page-stack":
        return renderPageStack();
      case "workbook-open":
        return renderWorkbookOpen();
      case "card-fan":
        return renderCardFan();
      case "minimal":
        return renderMinimal();
      default:
        return renderWorksheetFan();
    }
  };

  const renderWorksheetFan = () => {
    const layers = 5;
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: "-40px",
            borderRadius: "24px",
            background: `radial-gradient(ellipse at center, ${accent.glow}0.15) 0%, transparent 70%)`,
            filter: "blur(60px)",
            zIndex: -1,
            opacity: 0.4,
            animation: animated ? "pulse-glow 4s ease-in-out infinite" : "none",
          }}
        />
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            style={{
              ...layerStyle(i, layers, -12 + i * 5, i * -8, i * 4, 1 - i * 0.08, i * 0.5),
              zIndex: layers - i,
              animation: animated ? "mockup-fan-sway 8s ease-in-out infinite" : "none",
              animationDelay: `${i * 0.1 + r(i + 2) * 0.5}s`,
            }}
          >
            <div style={innerContentStyle}>
              <div style={{
                position: "absolute",
                inset: "12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}>
                {Array.from({ length: 6 }, (_, l) => (
                  <div key={l} style={{
                    height: "2px",
                    width: `${70 + r(l) * 20}%`,
                    marginLeft: `${5 + r(l) * 5}%`,
                    background: `linear-gradient(90deg, transparent, ${accent.foil}, transparent)`,
                    borderRadius: "1px",
                    opacity: 0.6 - l * 0.05,
                  }} />
                ))}
                <div style={{
                  height: "3px",
                  width: "85%",
                  margin: "0 auto",
                  background: `linear-gradient(90deg, transparent, ${accent.primary}, ${accentMap.gold.primary}, transparent)`,
                  borderRadius: "1.5px",
                  opacity: 0.9,
                }} />
              </div>
            </div>
          </div>
        ))}
      </>
    );
  };

  const renderCertificateStack = () => {
    const layers = 4;
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: "-30px",
            borderRadius: "20px",
            background: `radial-gradient(ellipse at center, ${accentMap.gold.glow}0.18) 0%, transparent 65%)`,
            filter: "blur(50px)",
            zIndex: -1,
            opacity: 0.5,
            animation: animated ? "pulse-glow 5s ease-in-out infinite" : "none",
          }}
        />
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            style={{
              ...layerStyle(i, layers, 8 - i * 6, i * -10, i * -3, 1 - i * 0.1, i * 0.3),
              zIndex: layers - i,
              background: "linear-gradient(155deg, rgba(212,175,55,0.12) 0%, rgba(255,255,255,0.03) 100%)",
              border: "1px solid rgba(212,175,55,0.25)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.15), 0 0 0 1px rgba(212,175,55,0.3)",
              animation: animated ? "mockup-certificate-float 7s ease-in-out infinite" : "none",
              animationDelay: `${i * 0.15 + r(i + 5) * 0.3}s`,
            }}
          >
            <div style={innerContentStyle}>
              <div style={{
                position: "absolute",
                inset: "6px",
                border: `2px solid ${accentMap.gold.primary}`,
                borderRadius: "6px",
                opacity: 0.6,
                boxShadow: `inset 0 0 20px ${accentMap.gold.glow}0.2), 0 0 20px ${accentMap.gold.glow}0.1)`,
              }} />
              <div style={{
                position: "absolute",
                bottom: "16px",
                right: "16px",
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                background: `radial-gradient(circle at 30% 30%, ${accentMap.gold.primary}, #92400E)`,
                border: "2px solid rgba(255,255,255,0.2)",
                boxShadow: `0 0 12px ${accentMap.gold.glow}0.6), inset 0 1px 0 rgba(255,255,255,0.3)`,
                animation: animated ? "mockup-seal-pulse 3s ease-in-out infinite" : "none",
              }} />
              <div style={{
                position: "absolute",
                top: "24px",
                left: "16px",
                right: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}>
                <div style={{ height: "3px", width: "45%", background: `linear-gradient(90deg, ${accentMap.gold.primary}, transparent)`, borderRadius: "2px", opacity: 0.8 }} />
                <div style={{ height: "2px", width: "70%", background: `linear-gradient(90deg, ${accentMap.gold.primary}80, transparent)`, borderRadius: "1px", opacity: 0.5 }} />
                <div style={{ height: "2px", width: "55%", background: `linear-gradient(90deg, ${accentMap.gold.primary}60, transparent)`, borderRadius: "1px", opacity: 0.4 }} />
              </div>
            </div>
          </div>
        ))}
      </>
    );
  };

  const renderPageStack = () => {
    const layers = 6;
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: "-20px",
            borderRadius: "16px",
            background: `radial-gradient(ellipse at center, ${accent.glow}0.12) 0%, transparent 60%)`,
            filter: "blur(40px)",
            zIndex: -1,
            opacity: 0.35,
            animation: animated ? "pulse-glow 6s ease-in-out infinite" : "none",
          }}
        />
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            style={{
              ...layerStyle(i, layers, 0, i * -6, 0, 1 - i * 0.06, i * 0.2),
              zIndex: layers - i,
              animation: animated ? "mockup-stack-breathe 5s ease-in-out infinite" : "none",
              animationDelay: `${i * 0.08}s`,
            }}
          >
            <div style={innerContentStyle}>
              <div style={{
                position: "absolute",
                inset: 0,
                opacity: 0.03,
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
              }} />
              <div style={{
                position: "absolute",
                bottom: "10px",
                right: "12px",
                fontSize: "11px",
                fontWeight: 600,
                color: "rgba(255,255,255,0.25)",
                fontFamily: "var(--font-grotesk)",
              }}>
                {layers - i}
              </div>
            </div>
          </div>
        ))}
      </>
    );
  };

  const renderWorkbookOpen = () => {
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: "-30px",
            borderRadius: "20px",
            background: `radial-gradient(ellipse at center, ${accent.glow}0.14) 0%, transparent 60%)`,
            filter: "blur(50px)",
            zIndex: -1,
            opacity: 0.4,
            animation: animated ? "pulse-glow 5s ease-in-out infinite" : "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "2%",
            top: "8%",
            width: "45%",
            height: "84%",
            borderRadius: "8px 0 0 8px",
            background: "linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRight: "none",
            boxShadow: "0 8px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.1), -4px 0 8px rgba(0,0,0,0.3)",
            transform: "rotateY(8deg) translateZ(12px)",
            transformOrigin: "right center",
            transformStyle: "preserve-3d",
            animation: animated ? "mockup-left-page 6s ease-in-out infinite" : "none",
          }}
        >
          <div style={innerContentStyle}>
            <div style={{
              position: "absolute",
              inset: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}>
              {Array.from({ length: 8 }, (_, l) => (
                <div key={l} style={{
                  height: "1.5px",
                  width: `${60 + Math.sin(l * 0.7 + seed) * 25}%`,
                  background: `linear-gradient(90deg, transparent, ${accent.foil}80, transparent)`,
                  borderRadius: "1px",
                  opacity: 0.4 + l * 0.03,
                }} />
              ))}
            </div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            right: "2%",
            top: "8%",
            width: "45%",
            height: "84%",
            borderRadius: "0 8px 8px 0",
            background: "linear-gradient(145deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderLeft: "none",
            boxShadow: "0 8px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.12), 4px 0 8px rgba(0,0,0,0.3)",
            transform: "rotateY(-8deg) translateZ(12px)",
            transformOrigin: "left center",
            transformStyle: "preserve-3d",
            animation: animated ? "mockup-right-page 6s ease-in-out infinite" : "none",
          }}
        >
          <div style={innerContentStyle}>
            <div style={{
              position: "absolute",
              top: 0,
              right: 0,
              width: "32px",
              height: "32px",
              borderRadius: "0 0 0 32px",
              background: "linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.15) 50%)",
              borderLeft: "1px solid rgba(0,0,0,0.1)",
              borderBottom: "1px solid rgba(0,0,0,0.1)",
            }} />
            <div style={{
              position: "absolute",
              inset: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}>
              {Array.from({ length: 8 }, (_, l) => (
                <div key={l} style={{
                  height: "1.5px",
                  width: `${55 + Math.cos(l * 0.7 + seed) * 30}%`,
                  background: `linear-gradient(90deg, ${accent.foil}80, transparent)`,
                  borderRadius: "1px",
                  opacity: 0.4 + l * 0.03,
                }} />
              ))}
            </div>
          </div>
        </div>
        <div style={{
          position: "absolute",
          left: "50%",
          top: "8%",
          bottom: "8%",
          width: "4px",
          background: "linear-gradient(180deg, transparent, rgba(0,0,0,0.4), transparent)",
          transform: "translateX(-50%)",
          filter: "blur(2px)",
          zIndex: 10,
        }} />
      </>
    );
  };

  const renderCardFan = () => {
    const cards = 7;
    return (
      <>
        {Array.from({ length: cards }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              bottom: "4%",
              left: "50%",
              width: "60%",
              height: "70%",
              borderRadius: "10px",
              background: "linear-gradient(155deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: `0 ${4 + i * 3}px ${12 + i * 4}px rgba(0,0,0,${0.5 + i * 0.05}), inset 0 1px 0 rgba(255,255,255,0.1), 0 0 0 1px rgba(255,255,255,0.05)`,
              transform: `translateX(${-50 + (i - cards/2) * 8}%) rotateZ(${(i - cards/2) * 6}deg) translateZ(${i * 4}px)`,
              transformOrigin: "bottom center",
              transformStyle: "preserve-3d",
              zIndex: cards - i,
              opacity: 1 - i * 0.07,
              animation: animated ? "mockup-card-fan 5s ease-in-out infinite" : "none",
              animationDelay: `${i * 0.06}s`,
            }}
          >
            <div style={innerContentStyle}>
              <div style={{
                position: "absolute",
                top: "10px",
                left: "10px",
                right: "10px",
                height: "6px",
                borderRadius: "3px",
                background: `linear-gradient(90deg, ${accent.primary}, ${accentMap.gold.primary})`,
                opacity: 0.7,
              }} />
              <div style={{
                position: "absolute",
                bottom: "10px",
                left: "10px",
                right: "10px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}>
                {Array.from({ length: 3 }, (_, l) => (
                  <div key={l} style={{
                    height: "1.5px",
                    width: `${40 + l * 20}%`,
                    background: `linear-gradient(90deg, transparent, ${accent.foil}, transparent)`,
                    borderRadius: "1px",
                    opacity: 0.5,
                  }} />
                ))}
              </div>
            </div>
          </div>
        ))}
      </>
    );
  };

  const renderMinimal = () => {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "16px",
          background: "linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",
          border: "1px solid rgba(255,255,255,0.12)",
          boxShadow: "0 12px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12), 0 0 0 1px rgba(255,255,255,0.1)",
          transformStyle: "preserve-3d",
          animation: animated ? "mockup-minimal-float 7s ease-in-out infinite" : "none",
        }}
      >
        <div style={{
          position: "absolute",
          inset: "16px",
          borderRadius: "10px",
          background: "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, transparent 100%)",
          border: "1px solid rgba(255,255,255,0.06)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)",
        }}>
          <div style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: `radial-gradient(circle at 30% 30%, ${accent.primary}40, transparent 70%)`,
            border: `1px solid ${accent.primary}40`,
            boxShadow: `0 0 30px ${accent.glow}0.3)`,
            animation: animated ? "mockup-accent-pulse 4s ease-in-out infinite" : "none",
          }} />
          <div style={{
            position: "absolute",
            bottom: "24px",
            left: "24px",
            right: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}>
            {Array.from({ length: 3 }, (_, l) => (
              <div key={l} style={{
                height: "2px",
                width: `${50 + l * 15}%`,
                margin: "0 auto",
                background: `linear-gradient(90deg, transparent, ${accent.foil}, transparent)`,
                borderRadius: "1px",
                opacity: 0.4 + l * 0.1,
              }} />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative ${className}`}
      style={containerStyle}
      role="img"
      aria-label={`Product mockup: ${variant.replace("-", " ")}`}
    >
      <style>{`
        @keyframes mockup-float {
          0%, 100% { transform: translateY(0) rotateX(0.5deg); }
          50% { transform: translateY(-8px) rotateX(-0.5deg); }
        }
        @keyframes mockup-fan-sway {
          0%, 100% { transform: rotateY(-12deg) translateX(0px) translateZ(0px); }
          25% { transform: rotateY(-8deg) translateX(2px) translateZ(4px); }
          75% { transform: rotateY(-16deg) translateX(-2px) translateZ(-2px); }
        }
        @keyframes mockup-certificate-float {
          0%, 100% { transform: rotateY(8deg) translateZ(0px) translateY(0px); }
          50% { transform: rotateY(4deg) translateZ(6px) translateY(-4px); }
        }
        @keyframes mockup-stack-breathe {
          0%, 100% { transform: translateZ(0px) scale(1); }
          50% { transform: translateZ(4px) scale(1.01); }
        }
        @keyframes mockup-left-page {
          0%, 100% { transform: rotateY(8deg) translateZ(12px); }
          50% { transform: rotateY(4deg) translateZ(16px); }
        }
        @keyframes mockup-right-page {
          0%, 100% { transform: rotateY(-8deg) translateZ(12px); }
          50% { transform: rotateY(-12deg) translateZ(16px); }
        }
        @keyframes mockup-card-fan {
          0%, 100% { transform: translateX(calc(-50% + 0px)) rotateZ(0deg) translateZ(0px); }
          50% { transform: translateX(calc(-50% + 4px)) rotateZ(2deg) translateZ(8px); }
        }
        @keyframes mockup-minimal-float {
          0%, 100% { transform: translateY(0) rotateX(0deg) rotateY(0deg); }
          33% { transform: translateY(-6px) rotateX(0.8deg) rotateY(-0.5deg); }
          66% { transform: translateY(4px) rotateX(-0.5deg) rotateY(0.8deg); }
        }
        @keyframes mockup-accent-pulse {
          0%, 100% { opacity: 0.6; transform: translate(-50%, -50%) scale(1); }
          50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes mockup-seal-pulse {
          0%, 100% { box-shadow: 0 0 12px rgba(212,175,55,0.6); }
          50% { box-shadow: 0 0 24px rgba(212,175,55,0.9), inset 0 1px 0 rgba(255,255,255,0.4); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.1); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}
      </style>
      {renderVariant()}
    </div>
  );
}

export default ProductMockup;