"use client";
import {useEffect} from "react";
import {initCapacitor} from "@/lib/capacitor-init";
export default function MobileInit(){useEffect(()=>{void initCapacitor()},[]);return null;}