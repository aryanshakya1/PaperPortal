"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type CameraStatus = "idle" | "requesting" | "active" | "error";

export interface CameraErrorInfo {
  readonly code: string;
  readonly message: string;
}

export interface VideoDeviceOption {
  readonly deviceId: string;
  readonly label: string;
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore tracks that are already stopped.
    }
  });
}

export function mapCameraError(err: unknown): CameraErrorInfo {
  if (typeof window !== "undefined") {
    const isSecure = window.isSecureContext;
    const isLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]";
    if (!isSecure && !isLocalhost) {
      return {
        code: "insecure-context",
        message: "Camera access requires a secure HTTPS connection (or localhost). You can upload an image instead.",
      };
    }
  }

  const name =
    typeof err === "object" && err !== null && "name" in err
      ? String((err as { name: unknown }).name)
      : "UnknownError";

  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        code: "NotAllowedError",
        message: "Camera permission was denied. Allow camera access in your browser settings or upload an image instead.",
      };
    case "NotFoundError":
    case "DevicesNotFoundError":
      return {
        code: "NotFoundError",
        message: "No camera was found on this device. Please upload an image or choose a sample sketch.",
      };
    case "NotReadableError":
    case "TrackStartError":
      return {
        code: "NotReadableError",
        message: "Your camera is currently unavailable or in use by another app. Close the other app or upload an image.",
      };
    case "OverconstrainedError":
      return {
        code: "OverconstrainedError",
        message: "The requested camera resolution or lens is unsupported on this device. Try switching cameras or uploading an image.",
      };
    case "SecurityError":
      return {
        code: "SecurityError",
        message: "Camera access is blocked by your browser security policy. Please upload an image instead.",
      };
    default:
      return {
        code: name,
        message: "Could not start the camera. You can try again or upload an image instead.",
      };
  }
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef<number>(0);
  const mountedRef = useRef<boolean>(true);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorInfo | null>(null);
  const [devices, setDevices] = useState<readonly VideoDeviceOption[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (mountedRef.current) {
      setVideoReady(false);
      setStatus("idle");
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  // Pause/stop camera when tab becomes hidden for privacy.
  useEffect(() => {
    if (status !== "active") return;
    const handleVisibility = () => {
      if (document.hidden) {
        stopCamera();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [status, stopCamera]);

  const enumerateCameras = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = list
        .filter((d) => d.kind === "videoinput")
        .map((d, index) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${index + 1}`,
        }));
      if (mountedRef.current) {
        setDevices(videoInputs);
      }
    } catch {
      // Ignore enumeration errors; capture still works with active stream.
    }
  }, []);

  const startCamera = useCallback(
    async (preferredDeviceId?: string) => {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setError({
          code: "unavailable",
          message: "Camera access is not supported in this browser context. Please upload an image instead.",
        });
        setStatus("error");
        return;
      }

      const myRequestId = requestIdRef.current + 1;
      requestIdRef.current = myRequestId;

      stopMediaStream(streamRef.current);
      streamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      setError(null);
      setVideoReady(false);
      setStatus("requesting");

      const videoConstraints: MediaTrackConstraints = preferredDeviceId
        ? {
            deviceId: { exact: preferredDeviceId },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          }
        : {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          };

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
      } catch (err) {
        // Retry once with minimal video constraints on OverconstrainedError.
        if (
          typeof err === "object" &&
          err !== null &&
          "name" in err &&
          (err as { name: unknown }).name === "OverconstrainedError"
        ) {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } catch (fallbackErr) {
            if (!mountedRef.current || requestIdRef.current !== myRequestId) return;
            setError(mapCameraError(fallbackErr));
            setStatus("error");
            return;
          }
        } else {
          if (!mountedRef.current || requestIdRef.current !== myRequestId) return;
          setError(mapCameraError(err));
          setStatus("error");
          return;
        }
      }

      // Discard stream if user canceled or switched mode while permission was pending.
      if (!mountedRef.current || requestIdRef.current !== myRequestId) {
        stopMediaStream(stream);
        return;
      }

      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const trackDeviceId = track?.getSettings?.().deviceId ?? preferredDeviceId ?? null;
      setActiveDeviceId(trackDeviceId);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch {
          // Autoplay promise may reject if interrupted; videoReady checks metadata below.
        }
      }

      setStatus("active");
      void enumerateCameras();
    },
    [enumerateCameras]
  );

  const switchCamera = useCallback(async () => {
    if (devices.length < 2) return;
    const currentIndex = devices.findIndex((d) => d.deviceId === activeDeviceId);
    const nextDevice = devices[(currentIndex + 1) % devices.length];
    if (nextDevice) {
      await startCamera(nextDevice.deviceId);
    }
  }, [activeDeviceId, devices, startCamera]);

  const capturePhoto = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
      return null;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Draw un-mirrored so handwritten text remains readable.
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", 0.94);
    });

    canvas.width = 0;
    canvas.height = 0;
    return blob;
  }, []);

  const handleVideoLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      setVideoReady(true);
    }
  }, []);

  return {
    videoRef,
    status,
    error,
    devices,
    videoReady,
    canSwitchCamera: devices.length > 1,
    startCamera,
    stopCamera,
    switchCamera,
    capturePhoto,
    handleVideoLoadedMetadata,
  };
}
