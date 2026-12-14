import { get } from "svelte/store";
import { languageStore, translate } from "./i18n";
import { normalizeSearchTitle } from "../utilities/search-title";

export class SearchPanelService {
  private readonly SEARCH_INPUT_SELECTOR = '.search-panel .search-bar .search-left input, .search-panel-content .search-bar input';
  private readonly SEARCH_SELECTED_SELECTOR = '.search-panel .search-bar .multiselect__single, .search-panel-content .search-bar .multiselect__single';
  private readonly CATEGORY_INPUT_SELECTOR = '.search-advanced-items .filter-group:nth-of-type(1) .filter-property:nth-of-type(1) input';
  private readonly RARITY_INPUT_SELECTOR = '.search-advanced-items .filter-group:nth-of-type(1) .filter-property:nth-of-type(2) input';
  private readonly STATS_SELECTOR = '.search-advanced-pane:last-child .filter-group-body .filter:not(.disabled) .filter-title, .filter-group-body .filter .filter-title';

  recommendTitle() {
    return this.getName() || translate(get(languageStore), "search.tradeFallback");
  }

  getCategory() {
    return this._scrapeInputValue(this.CATEGORY_INPUT_SELECTOR, 'Any');
  }

  getName() {
    const value = this._scrapeInputValue(this.SEARCH_INPUT_SELECTOR);
    // The site clears the input after an item is picked and shows the pick in
    // .multiselect__single instead (Vue 3 trade site).
    return (
      normalizeSearchTitle(value) ||
      normalizeSearchTitle(
        document.querySelector<HTMLElement>(this.SEARCH_SELECTED_SELECTOR)?.textContent
      )
    );
  }

  getRarity() {
    return this._scrapeInputValue(this.RARITY_INPUT_SELECTOR, 'Any');
  }

  getStats() {
    const stats: string[] = [];

    document.querySelectorAll(this.STATS_SELECTOR).forEach((item: any) => {
      let stat = item.innerText;
      stat = stat.trim().toLowerCase().replace(/^pseudo /, "");
      stats.push(stat);
    });

    return stats;
  }

  private _scrapeInputValue(selector: string, nullValue?: string): string | null {
    const input = document.querySelector(selector) as HTMLInputElement | null;
    if (!input) return null;

    const value = input.value;
    if (!value || (nullValue && value === nullValue)) return null;

    return value;
  }

}

export const searchPanelService = new SearchPanelService();
