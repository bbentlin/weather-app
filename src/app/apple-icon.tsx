import { ImageResponse } from "next/og"
 
export const runtime = "edge"
 
export const size = {
  width: 180,
  height: 180,
}
 
export const contentType = "image/png"
 
export default function AppleIcon() {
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
          borderRadius: "40px",
        }}
      >
        {/* Sun */}
        <div
          style={{
            position: "absolute",
            width: "70px",
            height: "70px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)",
            top: "30px",
            left: "30px",
            boxShadow: "0 0 40px rgba(251, 191, 36, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: "50px",
              height: "50px",
              borderRadius: "50%",
              background: "#fef3c7",
            }}
          />
        </div>
        
        {/* Cloud */}
        <div
          style={{
            position: "absolute",
            width: "90px",
            height: "50px",
            background: "white",
            borderRadius: "50px",
            bottom: "40px",
            right: "35px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "50px",
            height: "50px",
            background: "white",
            borderRadius: "50%",
            bottom: "50px",
            right: "50px",
          }}
        />
        <div
          style={{
            position: "absolute",
            width: "40px",
            height: "40px",
            background: "white",
            borderRadius: "50%",
            bottom: "50px",
            right: "90px",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}