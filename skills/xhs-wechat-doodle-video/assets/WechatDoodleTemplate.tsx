import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import scriptData from "./script.json";

type Turn = {
  side: "left" | "right";
  speaker: string;
  startSec: number;
  endSec: number;
  typingFromSec?: number;
  bubbleText: string;
  highlightText?: string;
  highlightStyle?: "danger" | "marker";
  captionText: string;
  fileCard?: {
    atSec: number;
    fileName: string;
    fileMeta: string;
    fileExt: string;
  };
  stickerFile?: string;
  stickerAtSec?: number;
  stickerMotion?: "shake" | "bounce" | "none";
};

const renderHighlighted = (
  text: string,
  highlight?: string,
  style?: "danger" | "marker"
) => {
  if (!highlight || !text.includes(highlight)) return text;
  const parts = text.split(highlight);
  return (
    <>
      {parts[0]}
      <span
        style={
          style === "danger"
            ? { color: "#DC2626", fontWeight: 900 }
            : {
                backgroundColor: "#FEF08A",
                padding: "2px 8px",
                borderRadius: 6,
                fontWeight: 900,
              }
        }
      >
        {highlight}
      </span>
      {parts.slice(1).join(highlight)}
    </>
  );
};

export const WechatDoodleTemplate: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const turns = scriptData.turns as Turn[];

  const isTyping = turns.some(
    (turn) =>
      turn.typingFromSec !== undefined &&
      t >= turn.typingFromSec &&
      t < turn.startSec
  );

  // Progressive auto-scroll triggered by fileCard and turns >= 2
  let scrollY = 0;
  turns.forEach((turn, idx) => {
    if (turn.fileCard) {
      scrollY += interpolate(
        t,
        [turn.fileCard.atSec - 0.1, turn.fileCard.atSec + 0.45],
        [0, -170],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
      );
    }
    if (idx >= 2) {
      scrollY += interpolate(
        t,
        [turn.startSec - 0.12, turn.startSec + 0.45],
        [0, idx === 2 ? -330 : -390],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
      );
    }
  });

  const pop = (sec: number) =>
    spring({
      frame: Math.max(0, frame - Math.round(sec * fps)),
      fps,
      config: { damping: 14, stiffness: 220 },
    });

  const activeCaption = turns.find((c) => t >= c.startSec && t <= c.endSec + 0.35);
  const ctaP = interpolate(
    t,
    [scriptData.ctaStartSec, scriptData.ctaStartSec + 0.5],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#EDEDED",
        fontFamily: '"Noto Sans CJK SC", "Droid Sans Fallback", sans-serif',
        color: "#111827",
        overflow: "hidden",
      }}
    >
      {/* Top Xiaohongshu Hook Banner */}
      <div style={{ position: "absolute", top: 96, left: 0, right: 0, zIndex: 30, padding: "0 44px" }}>
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: 24,
            padding: "20px 28px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
            border: "2.5px solid #111827",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: 24, color: "#DC2626", fontWeight: 800 }}>
              ● {scriptData.topTag}
            </div>
            <div style={{ fontSize: 40, fontWeight: 900, color: "#111827", marginTop: 4 }}>
              {scriptData.topTitle}
            </div>
          </div>
          <div
            style={{
              backgroundColor: "#FEF08A",
              color: "#111827",
              padding: "10px 18px",
              borderRadius: 14,
              fontSize: 26,
              fontWeight: 900,
              border: "2px solid #111827",
            }}
          >
            {scriptData.topBadge}
          </div>
        </div>
      </div>

      {/* WeChat Chat Window (respecting XHS right 112px and bottom 430px safe zones) */}
      <div
        style={{
          position: "absolute",
          top: 262,
          left: 36,
          right: 112,
          bottom: 430,
          backgroundColor: "#EDEDED",
          borderRadius: 28,
          border: "2px solid #D1D5DB",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 14px 36px rgba(0,0,0,0.07)",
        }}
      >
        <div
          style={{
            height: 82,
            backgroundColor: "#F7F7F7",
            borderBottom: "1.5px solid #E5E7EB",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 28px",
            flexShrink: 0,
            zIndex: 10,
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 700 }}>‹ 返回</span>
          <span style={{ fontSize: 30, fontWeight: 800 }}>
            {isTyping ? "对方正在输入..." : scriptData.chatHeader}
          </span>
          <span style={{ fontSize: 30 }}>···</span>
        </div>

        <div
          style={{
            flex: 1,
            padding: "28px 24px",
            transform: `translateY(${scrollY}px)`,
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <div style={{ textAlign: "center", fontSize: 22, color: "#9CA3AF" }}>
            {scriptData.timestampLabel}
          </div>

          {turns.map((turn, idx) => {
            const isLeft = turn.side === "left";
            const p = pop(turn.startSec);
            const stickerAt = turn.stickerAtSec ?? turn.startSec + 1.2;
            const sp = pop(stickerAt);
            const wiggle =
              turn.stickerMotion === "shake" && t >= stickerAt && t <= stickerAt + 2.5
                ? `translateX(${Math.sin(t * 28) * 3.5}px)`
                : turn.stickerMotion === "bounce" && t >= stickerAt && t <= stickerAt + 2.5
                ? `translateY(${Math.sin(t * 14) * 5}px)`
                : "";

            return (
              <React.Fragment key={idx}>
                {t >= turn.startSec - 0.03 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: isLeft ? "flex-start" : "flex-end",
                      alignItems: "flex-start",
                      gap: 16,
                      opacity: p,
                      transform: `translateY(${interpolate(p, [0, 1], [28, 0])}px)`,
                    }}
                  >
                    {isLeft && (
                      <div
                        style={{
                          width: 72,
                          height: 72,
                          borderRadius: 14,
                          backgroundColor: "#FEE2E2",
                          border: "2px solid #FCA5A5",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 30,
                          fontWeight: 900,
                          color: "#DC2626",
                          flexShrink: 0,
                        }}
                      >
                        {scriptData.leftAvatar}
                      </div>
                    )}
                    <div
                      style={{
                        maxWidth: "78%",
                        backgroundColor: isLeft ? "#FFFFFF" : "#95EC69",
                        padding: "22px 26px",
                        borderRadius: isLeft
                          ? "6px 20px 20px 20px"
                          : "20px 6px 20px 20px",
                        fontSize: 33,
                        lineHeight: 1.45,
                        fontWeight: 600,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                      }}
                    >
                      {renderHighlighted(turn.bubbleText, turn.highlightText, turn.highlightStyle)}
                    </div>
                    {!isLeft && (
                      <div
                        style={{
                          width: 72,
                          height: 72,
                          borderRadius: 14,
                          backgroundColor: "#FEF3C7",
                          border: "2px solid #F59E0B",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 30,
                          fontWeight: 900,
                          color: "#B45309",
                          flexShrink: 0,
                        }}
                      >
                        {scriptData.rightAvatar}
                      </div>
                    )}
                  </div>
                )}

                {turn.fileCard && t >= turn.fileCard.atSec - 0.04 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: isLeft ? "flex-start" : "flex-end",
                      marginLeft: isLeft ? 88 : 0,
                      marginRight: isLeft ? 0 : 88,
                      opacity: pop(turn.fileCard.atSec),
                      transform: `scale(${interpolate(pop(turn.fileCard.atSec), [0, 1], [0.85, 1])})`,
                      transformOrigin: isLeft ? "left top" : "right top",
                    }}
                  >
                    <div
                      style={{
                        width: 560,
                        backgroundColor: "#FFFFFF",
                        borderRadius: 18,
                        padding: "22px 24px",
                        border: "2.5px solid #10B981",
                        boxShadow: "0 8px 20px rgba(16,185,129,0.16)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 18,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.3 }}>
                          {turn.fileCard.fileName}
                        </div>
                        <div style={{ fontSize: 23, color: "#059669", fontWeight: 700, marginTop: 8 }}>
                          {turn.fileCard.fileMeta}
                        </div>
                      </div>
                      <div
                        style={{
                          width: 82,
                          height: 82,
                          borderRadius: 14,
                          backgroundColor: "#10B981",
                          color: "#FFFFFF",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 34,
                          fontWeight: 900,
                          flexShrink: 0,
                        }}
                      >
                        {turn.fileCard.fileExt}
                      </div>
                    </div>
                  </div>
                )}

                {turn.stickerFile && t >= stickerAt - 0.04 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: isLeft ? "flex-start" : "flex-end",
                      marginLeft: isLeft ? 88 : 0,
                      marginRight: isLeft ? 0 : 88,
                      opacity: sp,
                      transform: `scale(${interpolate(sp, [0, 1], [0.7, 1])}) ${wiggle}`,
                      transformOrigin: isLeft ? "left top" : "right top",
                    }}
                  >
                    <div
                      style={{
                        width: 240,
                        height: 240,
                        borderRadius: 24,
                        backgroundColor: "#FFFFFF",
                        padding: 10,
                        border: "2.5px solid #E5E7EB",
                        boxShadow: "0 6px 16px rgba(0,0,0,0.06)",
                        overflow: "hidden",
                      }}
                    >
                      <Img
                        src={staticFile(turn.stickerFile)}
                        style={{ width: "100%", height: "100%", objectFit: "contain" }}
                      />
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Synced Subtitle + CTA Banner */}
      <div
        style={{
          position: "absolute",
          left: 36,
          right: 112,
          bottom: 295,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          zIndex: 40,
        }}
      >
        {ctaP > 0.01 && (
          <div
            style={{
              width: "100%",
              backgroundColor: "#FEF08A",
              border: "3px solid #111827",
              borderRadius: 20,
              padding: "16px 24px",
              textAlign: "center",
              fontSize: 31,
              fontWeight: 900,
              boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
              opacity: ctaP,
              transform: `translateY(${interpolate(ctaP, [0, 1], [24, 0])}px)`,
            }}
          >
            {scriptData.ctaBanner}
          </div>
        )}
        {activeCaption && (
          <div
            style={{
              backgroundColor: "rgba(17, 24, 39, 0.88)",
              color: "#FFFFFF",
              padding: "14px 26px",
              borderRadius: 16,
              fontSize: 30,
              fontWeight: 700,
              textAlign: "center",
              lineHeight: 1.35,
              maxWidth: "100%",
            }}
          >
            <span
              style={{
                color: activeCaption.side === "right" ? "#86EFAC" : "#FCA5A5",
                marginRight: 10,
              }}
            >
              {activeCaption.speaker}：
            </span>
            {activeCaption.captionText}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
