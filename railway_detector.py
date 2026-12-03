import cv2
from ultralytics import YOLO
from pathlib import Path


class RailwayDetector:
    def __init__(self):
        print("Loading YOLO model...")
        self.model = YOLO("yolo11n.pt")
        print("YOLO model loaded successfully!")

    def detect(self, video_path):
        cap = cv2.VideoCapture(str(video_path))

        if not cap.isOpened():
            raise ValueError(f"Cannot open video: {video_path}")

        print("Starting object detection. Press Q to stop.")

        while True:
            ret, frame = cap.read()

            if not ret:
                break

            results = self.model(frame, conf=0.40, verbose=False)
            annotated_frame = results[0].plot()

            cv2.imshow(
                "RailGuard AI - Railway Detection",
                annotated_frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

        cap.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    detector = RailwayDetector()

    video = Path(
        r"C:\Users\ADMIN\Downloads\WhatsApp Video 2026-11-22 at 2.24.37 PM.mp4"
    )

    if video.exists():
        detector.detect(video)
    else:
        print("Video file not found. Check the video path.")