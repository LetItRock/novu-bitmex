"use client";

import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import type { JsonLogicAnd, JsonLogicEqual, JsonLogicOr, JsonLogicVar, RulesLogic } from "@novu/nextjs/hooks";
import { useCreateSubscription, useSubscription } from "@novu/nextjs/hooks";

type Instrument = "XBTUSD" | "ETHUSD" | "SOLUSD";
type PriceThreshold = number;
type TimeThreshold = "1H" | "2H" | "3H" | "1D" | "2D" | "3D" | "7D";

type AlertRule = {
  id: string;
  symbol: Instrument;
  movement: PriceThreshold;
  timeThreshold: TimeThreshold;
};

const INSTRUMENTS: Instrument[] = ["XBTUSD", "ETHUSD", "SOLUSD"];
const PRICE_THRESHOLDS: string[] = Array.from({ length: 20 }, (_, i) => ((i + 1) * 0.05).toFixed(2));
const TIME_THRESHOLDS: TimeThreshold[] = ["1H", "2H", "3H", "1D", "2D", "3D", "7D"];

const rulesToCondition = (rules: AlertRule[]): RulesLogic =>
  rules.reduce(
    (acc, rule) => {
      const ruleCondition: RulesLogic = {
        and: [
          { "==": [{ var: `payload.symbol` }, rule.symbol] },
          { "==": [{ var: `payload.movement` }, rule.movement] },
          {
            "==": [
              rule.timeThreshold.includes("D") ? { var: `payload.timespan.days` } : { var: `payload.timespan.hours` },
              rule.timeThreshold.includes("D")
                ? parseInt(rule.timeThreshold.replace("D", ""))
                : parseInt(rule.timeThreshold.replace("H", "")),
            ],
          },
        ],
      };
      acc.or.push(ruleCondition);
      return acc;
    },
    { or: [] } as { or: [] } as JsonLogicOr,
  );

const conditionToRules = (condition?: RulesLogic): AlertRule[] => {
  if (!condition || typeof condition !== "object" || !("or" in condition)) return [];

  return condition.or.map((orStatement, index) => {
    const andStatement = (orStatement as JsonLogicAnd).and;
    const symbolVar = andStatement[0] as JsonLogicEqual;
    const movementVar = andStatement[1] as JsonLogicEqual;
    const timeThresholdVar = andStatement[2] as JsonLogicEqual;

    return {
      id: `${index + 1}`,
      symbol: symbolVar["=="][1] as Instrument,
      movement: movementVar["=="][1] as PriceThreshold,
      timeThreshold: (timeThresholdVar["=="][0] as JsonLogicVar).var?.toString().includes("days")
        ? (`${timeThresholdVar["=="][1]}D` as TimeThreshold)
        : (`${timeThresholdVar["=="][1]}H` as TimeThreshold),
    };
  });
};

const subscriptionIdentifier = `${process.env.NEXT_PUBLIC_NOVU_SUBSCRIBER_ID}-price-movement`;

export const Subscription = () => {
  const [isSaving, setIsSaving] = useState(false);
  const [rules, setRules] = useState<AlertRule[]>([]);

  const { subscription, isLoading } = useSubscription({
    topicKey: "price-movement",
    identifier: subscriptionIdentifier,
  });

  const { create, isCreating } = useCreateSubscription();

  useEffect(() => {
    if (subscription) {
      const rules = conditionToRules(subscription.preferences[0].condition);
      console.log("useEffect", { rules });
      // eslint-disable-next-line
      setRules(rules);
    }
  }, [subscription]);

  const createOrUpdateSubscription = async (newRules: AlertRule[]) => {
    const newCondition = rulesToCondition(newRules);
    setIsSaving(true);
    setRules(newRules);
    if (subscription) {
      await subscription?.updatePreference({ workflowId: "price-movement", value: newCondition });
    } else {
      await create({
        topicKey: "price-movement",
        identifier: subscriptionIdentifier,
        preferences: [{ workflowId: "price-movement", condition: newCondition }],
      });
    }
    setIsSaving(false);
  };

  const addRule = async () => {
    const newId = rules.length + 1;
    const newRule: AlertRule = {
      id: newId.toString(),
      symbol: "XBTUSD",
      movement: 0.05,
      timeThreshold: "1H",
    };
    const newRules = [...rules, newRule];
    createOrUpdateSubscription(newRules);
  };

  const removeRule = async (id: string) => {
    const newRules = rules.filter((rule) => rule.id !== id);
    createOrUpdateSubscription(newRules);
  };

  const updateRule = async (id: string, updates: Partial<Omit<AlertRule, "id">>) => {
    console.log("updateRule", { id, updates });
    const newRules = rules.map((rule) => (rule.id === id ? { ...rule, ...updates } : rule));
    createOrUpdateSubscription(newRules);
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg w-full max-w-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="space-y-2">
              <div className="h-7 bg-gray-200 dark:bg-gray-800 rounded w-48 animate-pulse"></div>
              <div className="h-4 bg-gray-100 dark:bg-gray-800/50 rounded w-64 animate-pulse"></div>
            </div>
            <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-full animate-pulse"></div>
          </div>

          <div className="space-y-4">
            <div className="p-4 sm:p-5 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <div className="mb-4">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-16 animate-pulse"></div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16 animate-pulse"></div>
                  <div className="h-10 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700 animate-pulse"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24 animate-pulse"></div>
                  <div className="h-10 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700 animate-pulse"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20 animate-pulse"></div>
                  <div className="h-10 bg-white dark:bg-gray-900 rounded-lg border border-gray-300 dark:border-gray-700 animate-pulse"></div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full animate-pulse"></div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 h-10 bg-gray-100 dark:bg-gray-800 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 animate-pulse"></div>
            <div className="flex-1 h-10 bg-purple-200 dark:bg-purple-900/30 rounded-lg animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg w-full max-w-2xl overflow-hidden border border-gray-200 dark:border-gray-800">
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Price Alert Rules</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Configure alerts for price movements across different instruments
            </p>
          </div>
          <button
            type="button"
            className="w-8 h-8 rounded-full border border-gray-300 dark:border-gray-700 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
            aria-label="Information"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {rules.length === 0 ? (
            <div className="text-center py-12 px-4 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
              <svg
                className="w-8 h-8 mx-auto text-gray-400 dark:text-gray-600 mb-4"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
              </svg>
              <p className="text-gray-500 dark:text-gray-400 text-sm">No alert rules configured</p>
              <p className="text-gray-400 dark:text-gray-500 text-xs mt-1">Add your first rule to get started</p>
            </div>
          ) : (
            rules.map((rule, index) => (
              <div
                key={rule.id}
                className="p-4 sm:p-5 border border-gray-200 dark:border-gray-800 rounded-lg bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 px-2.5 py-1 rounded-full border border-gray-200 dark:border-gray-700">
                      Rule {index + 1}
                    </span>
                  </div>
                  {rules.length > 1 && (
                    <button
                      onClick={() => removeRule(rule.id)}
                      className="text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      aria-label="Remove rule"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                      </svg>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Instrument</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition-all outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400 focus:border-transparent">
                        <span className="font-mono font-medium">{rule.symbol}</span>
                        <svg
                          className="w-4 h-4 text-gray-500"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-40">
                        <DropdownMenuRadioGroup
                          value={rule.symbol}
                          onValueChange={(value) => updateRule(rule.id, { symbol: value as Instrument })}
                        >
                          {INSTRUMENTS.map((instrument) => (
                            <DropdownMenuRadioItem key={instrument} value={instrument}>
                              <span className="font-mono">{instrument}</span>
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Price Movement</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition-all outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400 focus:border-transparent">
                        <span className="font-medium">{rule.movement * 100}%</span>
                        <svg
                          className="w-4 h-4 text-gray-500"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-32 max-h-64 overflow-y-auto">
                        <DropdownMenuRadioGroup
                          value={rule.movement.toString()}
                          onValueChange={(value) => updateRule(rule.id, { movement: parseFloat(value) })}
                        >
                          {PRICE_THRESHOLDS.map((threshold) => (
                            <DropdownMenuRadioItem key={threshold} value={threshold}>
                              {parseFloat(threshold) * 100}%
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Time Period</label>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800 transition-all outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400 focus:border-transparent">
                        <span className="font-medium">{rule.timeThreshold}</span>
                        <svg
                          className="w-4 h-4 text-gray-500"
                          fill="none"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path d="M19 9l-7 7-7-7"></path>
                        </svg>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-32">
                        <DropdownMenuRadioGroup
                          value={rule.timeThreshold}
                          onValueChange={(value) => updateRule(rule.id, { timeThreshold: value as TimeThreshold })}
                        >
                          {TIME_THRESHOLDS.map((threshold) => (
                            <DropdownMenuRadioItem key={threshold} value={threshold}>
                              {threshold}
                            </DropdownMenuRadioItem>
                          ))}
                        </DropdownMenuRadioGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Alert when <span className="font-semibold text-gray-900 dark:text-white">{rule.symbol}</span> moves{" "}
                    <span className="font-semibold text-gray-900 dark:text-white">{rule.movement}%</span> within{" "}
                    <span className="font-semibold text-gray-900 dark:text-white">{rule.timeThreshold}</span>
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            onClick={addRule}
            className="cursor-pointer flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:border-purple-500 dark:hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:text-purple-600 dark:hover:text-purple-400 transition-all font-medium text-sm"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M12 4v16m8-8H4"></path>
            </svg>
            Add Rule
          </button>

          {(isCreating || isSaving) && (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Saving...
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
