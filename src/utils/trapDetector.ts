/**
 * v1.4.41: satu sumber bersama di shared/trapDetector.ts.
 * File ini hanya re-export supaya import lama tetap jalan dan
 * client/server tidak bisa divergen lagi.
 */
export * from "../../shared/trapDetector";
