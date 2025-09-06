"use client";
import LatentSpaceVisualizer from "@/components/LatentSpaceVisualiser";
import type React from "react";
import { useEffect, useRef, useState, useCallback } from "react";

interface Position {
  x: number;
  y: number;
}

interface Velocity {
  x: number;
  y: number;
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);

  const [dotPosition, setDotPosition] = useState<Position>({ x: 0, y: 0 });
  const [velocity, setVelocity] = useState<Velocity>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [joystickPosition, setJoystickPosition] = useState<Position>({
    x: 0,
    y: 0,
  });

  const DOT_SIZE = 8;
  const MAX_SPEED = 2;
  const JOYSTICK_SIZE = 120;
  const KNOB_SIZE = 40;
  const CANVAS_SIZE = 400;

  // Convert dot position from canvas coordinates (0-400) to latent space (-3 to +3)
  const convertToLatentSpace = (canvasPos: number): number => {
    return (canvasPos / CANVAS_SIZE) * 6 - 3;
  };

  // Initialize dot position to center of canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      setDotPosition({
        x: canvas.width / 2,
        y: canvas.height / 2,
      });
    }
  }, []);

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          setVelocity((prev) => ({ ...prev, y: -MAX_SPEED }));
          break;
        case "ArrowDown":
          setVelocity((prev) => ({ ...prev, y: MAX_SPEED }));
          break;
        case "ArrowLeft":
          setVelocity((prev) => ({ ...prev, x: -MAX_SPEED }));
          break;
        case "ArrowRight":
          setVelocity((prev) => ({ ...prev, x: MAX_SPEED }));
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
        case "ArrowDown":
          setVelocity((prev) => ({ ...prev, y: 0 }));
          break;
        case "ArrowLeft":
        case "ArrowRight":
          setVelocity((prev) => ({ ...prev, x: 0 }));
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  // Handle joystick input
  const handleJoystickMove = useCallback((clientX: number, clientY: number) => {
    const joystick = joystickRef.current;
    if (!joystick) return;

    const rect = joystick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const maxDistance = (JOYSTICK_SIZE - KNOB_SIZE) / 2;

    if (distance <= maxDistance) {
      setJoystickPosition({ x: deltaX, y: deltaY });
      setVelocity({
        x: (deltaX / maxDistance) * MAX_SPEED,
        y: (deltaY / maxDistance) * MAX_SPEED,
      });
    } else {
      const angle = Math.atan2(deltaY, deltaX);
      const limitedX = Math.cos(angle) * maxDistance;
      const limitedY = Math.sin(angle) * maxDistance;

      setJoystickPosition({ x: limitedX, y: limitedY });
      setVelocity({
        x: (limitedX / maxDistance) * MAX_SPEED,
        y: (limitedY / maxDistance) * MAX_SPEED,
      });
    }
  }, []);

  const handleJoystickStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    handleJoystickMove(clientX, clientY);
  };

  const handleJoystickEnd = () => {
    setIsDragging(false);
    setJoystickPosition({ x: 0, y: 0 });
    setVelocity({ x: 0, y: 0 });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        handleJoystickMove(e.clientX, e.clientY);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isDragging) {
        e.preventDefault();
        handleJoystickMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleJoystickEnd);
      document.addEventListener("touchmove", handleTouchMove, {
        passive: false,
      });
      document.addEventListener("touchend", handleJoystickEnd);
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleJoystickEnd);
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleJoystickEnd);
    };
  }, [isDragging, handleJoystickMove]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      // Update dot position
      setDotPosition((prev) => {
        const newX = Math.max(
          DOT_SIZE,
          Math.min(canvas.width - DOT_SIZE, prev.x + velocity.x)
        );
        const newY = Math.max(
          DOT_SIZE,
          Math.min(canvas.height - DOT_SIZE, prev.y + velocity.y)
        );
        return { x: newX, y: newY };
      });

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw dot
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(dotPosition.x, dotPosition.y, DOT_SIZE, 0, 2 * Math.PI);
      ctx.fill();

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [dotPosition, velocity]);

  return (
    <div className="h-screen bg-background p-4 flex flex-col overflow-hidden items-center">
      <div className="max-w-xl">
        {/* Canvas - takes up most of the space */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md aspect-square">
            <canvas
              ref={canvasRef}
              width={400}
              height={400}
              className="w-full h-full bg-white border border-border rounded-lg shadow-sm"
            />
          </div>
        </div>

        {/* Bottom section with generated image and joystick */}
        <div className="flex justify-between items-end p-4 flex-shrink-0 gap-6">
          {/* Generated image on bottom left - takes up half the width */}
          <div className="flex-1 flex flex-col items-center gap-2">
            {/* <div className="text-xs text-muted-foreground">Generated Image</div> */}
            <LatentSpaceVisualizer
              input1={convertToLatentSpace(dotPosition.x)}
              input2={convertToLatentSpace(dotPosition.y)}
            />
          </div>

          {/* Joystick on bottom right */}
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-muted-foreground">
              Use arrow keys or drag
            </p>
            <div
              ref={joystickRef}
              className="relative bg-gray-200 rounded-full shadow-inner cursor-pointer select-none"
              style={{
                width: JOYSTICK_SIZE,
                height: JOYSTICK_SIZE,
              }}
              onMouseDown={handleJoystickStart}
              onTouchStart={handleJoystickStart}
            >
              <div
                ref={knobRef}
                className="absolute bg-gray-600 rounded-full shadow-lg transition-transform"
                style={{
                  width: KNOB_SIZE,
                  height: KNOB_SIZE,
                  left: "50%",
                  top: "50%",
                  transform: `translate(-50%, -50%) translate(${joystickPosition.x}px, ${joystickPosition.y}px)`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
