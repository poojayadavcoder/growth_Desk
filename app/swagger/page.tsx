"use client";

import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";
import { swaggerSpec } from "@/lib/swagger";

export default function SwaggerPage() {
  return (
    <div style={{ height: "100vh" }}>
      <SwaggerUI spec={swaggerSpec} />
    </div>
  );
}
