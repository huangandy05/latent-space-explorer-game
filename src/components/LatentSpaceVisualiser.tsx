// biome-ignore-file
// @ts-nocheck
import React, { useEffect, useRef, useState } from "react";
import * as tf from "@tensorflow/tfjs";

function toPixels(tensor: any) {
  const pixels = tensor.dataSync();
  const shape = tensor.shape;
  const height = shape[0];
  const width = shape[1];
  const imageData = new ImageData(width, height);
  for (let i = 0; i < pixels.length; i++) {
    const value = pixels[i] * 255; // assuming output is normalized 0-1
    imageData.data[i * 4] = value;
    imageData.data[i * 4 + 1] = value;
    imageData.data[i * 4 + 2] = value;
    imageData.data[i * 4 + 3] = 255;
  }
  return imageData;
}

const LatentSpaceVisualizer = ({ input1 = 0, input2 = 0 }) => {
  const canvasRef = useRef(null);
  const [model, setModel] = useState<tf.LayersModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load model.json once from public folder
  useEffect(() => {
    const loadModel = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log("Starting to load model from /model.json");

        // First check if we can fetch the model.json
        const response = await fetch("/model.json");
        if (!response.ok) {
          throw new Error(`Failed to fetch model.json: ${response.status}`);
        }
        const modelData = await response.json();
        console.log(
          "Model.json fetched successfully, format:",
          modelData.format
        );

        const m = await tf.loadLayersModel("/model1.json");
        setModel(m);
        console.log("Model loaded successfully");
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("Detailed error loading model:", {
          message: errorMessage,
          stack: error instanceof Error ? error.stack : undefined,
          name: error instanceof Error ? error.name : 'Unknown',
        });
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };
    loadModel();
  }, []);

  // Generate image when model is ready or inputs change
  useEffect(() => {
    if (!model) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    // Set canvas internal resolution to 28x28 for the model output
    canvas.width = 28;
    canvas.height = 28;

    const generateImage = async () => {
      try {
        const z = tf.tensor2d([[input1, input2]]);
        const output = model.predict(z); // [1,28,28,1]
        const imgTensor = output.reshape([28, 28]);

        const imageData = toPixels(imgTensor);
        ctx.putImageData(imageData, 0, 0);

        z.dispose();
        output.dispose();
        imgTensor.dispose();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error("Error generating image:", errorMessage);
      }
    };

    generateImage();
  }, [model, input1, input2]);

  if (loading) {
    return (
      <div
        style={{
          width: 200,
          height: 200,
          border: "2px solid black",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "14px",
          backgroundColor: "#f5f5f5",
        }}
      >
        Loading...
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          width: 200,
          height: 200,
          border: "2px solid red",
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "14px",
          color: "red",
          backgroundColor: "#fff5f5",
        }}
      >
        Error
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        border: "2px solid black",
        borderRadius: "8px",
        width: 200,
        height: 200,
        imageRendering: "pixelated",
      }}
    />
  );
};

export default LatentSpaceVisualizer;
