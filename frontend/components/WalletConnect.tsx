"use client";

import { useState, useEffect } from "react";
import { showConnect, disconnect } from "@stacks/connect";
import { StacksTestnet, StacksMainnet } from "@stacks/network";

const APP_DETAILS = {
  name: "BITWORTH",
  icon: "https://bitworth.vercel.app/logo-512.png",
};

const NETWORK =
  process.env.NEXT_PUBLIC_NETWORK === "mainnet"
    ? new StacksMainnet()
    : new StacksTestnet();

interface WalletState {
  connected: boolean;
  stacksAddress: string | null;
  btcAddress: string | null;
}

interface WalletConnectProps {
  onConnect?: (state: WalletState) => void;
  onDisconnect?: () => void;
}

export function WalletConnect({ onConnect, onDisconnect }: WalletConnectProps) {
  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    stacksAddress: null,
    btcAddress: null,
  });

  useEffect(() => {
    // Check if already connected
    const userData = localStorage.getItem("scaffold_wallet");
    if (userData) {
      try {
        const parsed = JSON.parse(userData);
        setWallet(parsed);
      } catch {
        localStorage.removeItem("scaffold_wallet");
      }
    }
  }, []);

  const handleConnect = () => {
    showConnect({
      appDetails: APP_DETAILS,
      onFinish: (data) => {
        const state: WalletState = {
          connected: true,
          stacksAddress:
            data.userSession?.loadUserData?.()?.profile?.stxAddress?.mainnet ??
            null,
          btcAddress:
            data.userSession?.loadUserData?.()?.profile?.btcAddress?.p2wpkh
              ?.mainnet ?? null,
        };
        setWallet(state);
        localStorage.setItem("scaffold_wallet", JSON.stringify(state));
        onConnect?.(state);
      },
      onCancel: () => {},
    });
  };

  const handleDisconnect = () => {
    disconnect();
    const state: WalletState = {
      connected: false,
      stacksAddress: null,
      btcAddress: null,
    };
    setWallet(state);
    localStorage.removeItem("scaffold_wallet");
    onDisconnect?.();
  };

  if (wallet.connected && wallet.stacksAddress) {
    return (
      <div className="flex items-center gap-3">
        <div className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2">
          <p className="text-gray-400 text-xs">Connected</p>
          <p className="text-white text-sm font-mono">
            {wallet.stacksAddress.slice(0, 8)}...{wallet.stacksAddress.slice(-6)}
          </p>
        </div>
        <button
          onClick={handleDisconnect}
          className="text-gray-500 hover:text-gray-300 text-sm transition-colors"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleConnect}
      className="bg-orange-500 hover:bg-orange-400 text-black font-bold px-6 py-2.5 rounded-lg transition-colors"
    >
      Connect Wallet
    </button>
  );
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    stacksAddress: null,
    btcAddress: null,
  });

  useEffect(() => {
    const userData = localStorage.getItem("scaffold_wallet");
    if (userData) {
      try {
        setWallet(JSON.parse(userData));
      } catch {
        localStorage.removeItem("scaffold_wallet");
      }
    }
  }, []);

  return wallet;
}
