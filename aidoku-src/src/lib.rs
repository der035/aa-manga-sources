#![no_std]
use aidoku::{alloc::{vec, String, Vec}, imports::net::Request, prelude::*, Chapter, ContentRating, FilterValue, Manga, MangaPageResult, MangaStatus, Page, PageContent, Result, Source};
use serde::Deserialize;
const BASE: &str = "https://www.peppercarrot.com";
const INDEX: &str = "https://www.peppercarrot.com/0_sources/episodes.json";
const TITLE: &str = "小辣椒与萝卜头";
const DESC: &str = "David Revoy 原作，中文翻译署名见各话。CC BY 4.0。";
#[derive(Deserialize)]
struct Episode { name: String, total_pages: u32, translated_languages: Vec<String> }
impl Episode {
    fn number(&self) -> Option<u32> {
        let (ep, slug) = self.name.split_once('_')?;
        if slug.is_empty() || !slug.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') { return None; }
        ep.strip_prefix("ep")?.parse().ok()
    }
    fn valid(&self) -> bool {
        self.number().is_some_and(|n| n > 0) && (1..=200).contains(&self.total_pages) && self.translated_languages.iter().any(|s| s == "cn")
    }
    fn image(&self, page: Option<u32>) -> String {
        let n = self.number().unwrap_or(0);
        let suffix = match page { Some(p) => format!("P{p:02}"), None => String::new() };
        format!("{BASE}/0_sources/{}/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E{n:02}{suffix}.jpg",self.name)
    }
}
fn episodes() -> Result<Vec<Episode>> {
    let mut es: Vec<Episode> = Request::get(INDEX)?.json_owned()?;
    es.retain(Episode::valid);
    es.sort_by_key(|e| core::cmp::Reverse(e.number().unwrap_or(0)));
    es.dedup_by_key(|e| e.number());
    Ok(es)
}
fn title() -> Manga {
    Manga { key: "peppercarrot-cn".into(), title: TITLE.into(), authors: Some(vec!["David Revoy".into()]), description: Some(DESC.into()), status: MangaStatus::Ongoing, content_rating: ContentRating::Safe, url: Some("https://www.peppercarrot.com/cn/".into()), cover: Some("https://www.peppercarrot.com/0_sources/ep39_The-Tavern/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E39.jpg".into()), ..Default::default() }
}
struct PepperSource;
impl Source for PepperSource {
    fn new() -> Self { Self }
    fn get_search_manga_list(&self, query: Option<String>, page: i32, _filters: Vec<FilterValue>) -> Result<MangaPageResult> {
        let q = query.as_deref().unwrap_or("").trim().to_lowercase();
        let matched = [TITLE, "pepper&carrot", "pepper and carrot", "david revoy"].iter().any(|s| s.to_lowercase().contains(&q));
        Ok(MangaPageResult { entries: if page == 1 && matched { vec![title()] } else { vec![] }, has_next_page: false })
    }
    fn get_manga_update(&self, mut manga: Manga, needs_details: bool, needs_chapters: bool) -> Result<Manga> {
        if needs_details { manga = title(); }
        if needs_chapters { manga.chapters = Some(episodes()?.into_iter().map(|e| { let n = e.number().unwrap_or(0); Chapter { key: e.name, chapter_number: Some(n as f32), title: Some(format!("第 {n} 话")), ..Default::default() } }).collect()); }
        Ok(manga)
    }
    fn get_page_list(&self, _manga: Manga, chapter: Chapter) -> Result<Vec<Page>> {
        let Some(e) = episodes()?.into_iter().find(|e| e.name == chapter.key) else { return Ok(vec![]); };
        Ok((0..=e.total_pages).map(|p| Page { content: PageContent::url(e.image(Some(p))), ..Default::default() }).collect())
    }
}
register_source!(PepperSource);
