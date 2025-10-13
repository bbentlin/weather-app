import { ImageResponse } from "next/og";

export const runtime = "edge";

export const size = {
  width: 32,
  height: 32,
}

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0ea5e9 0%, #3b82f6 100%)",
          borderRadius: "6px",
        }}
      >
        {/* Sun */}
        <div
          style={{
            position: "absolute",
            width: "14px",
            height: "14px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)",
            top: "6px",
            left: "6px",
            boxShadow: "0 0 8px rgba(251, 191, 36, 0.6)",
          }} 
        />

        {/* Cloud */}
        <div
          style={{
            position: "absolute",
            width: "18px",
            height: "10px",
            background: "white",
            borderRadius: "10px",
            bottom: "8px",
            right: "7px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
          }} 
        />
        <div 
          style={{
            position: "absolute",
            width: "10px",
            height: "10px",
            background: "white",
            borderRadius: "50%",
            bottom: "10px",
            right: "10px",
          }}
        />
        <div 
          style={{
            position: "absolute",
            width: "8px",
            height: "8px",
            background: "white",
            borderRadius: "50%",
            bottom: "10px",
            right: "18px",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}