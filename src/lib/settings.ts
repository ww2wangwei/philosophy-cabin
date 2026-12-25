"use client";
import { DEFAULT_SETTINGS, type ModelSettings } from "./settings-shared";
import { readModel,writeModel,eraseModel } from "./native-bridge";
export type {ModelSettings};
export {DEFAULT_SETTINGS};
export const loadSettings=readModel;
export const saveSettings=writeModel;
export const clearSettings=eraseModel;