import type { ReactDoctorConfig } from "react-doctor/api";

export default {
  ignore: {
    files: ["src-tauri/target/**"],
  },
} satisfies ReactDoctorConfig;
