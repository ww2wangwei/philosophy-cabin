import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
 appId:"com.philosophy.cabin",
 appName:"哲学小屋",
 webDir:"out",
 server:{androidScheme:"https",cleartext:false},
 android:{allowMixedContent:false,backgroundColor:"#13110F"}
};
export default config;