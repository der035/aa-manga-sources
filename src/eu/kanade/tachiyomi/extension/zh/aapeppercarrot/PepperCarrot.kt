package eu.kanade.tachiyomi.extension.zh.aapeppercarrot

import eu.kanade.tachiyomi.source.model.FilterList
import eu.kanade.tachiyomi.source.model.MangasPage
import eu.kanade.tachiyomi.source.model.Page
import eu.kanade.tachiyomi.source.model.SChapter
import eu.kanade.tachiyomi.source.model.SManga
import eu.kanade.tachiyomi.source.online.HttpSource
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.Request
import okhttp3.Response

class PepperCarrot : HttpSource() {
    override val name = PepperApi.NAME
    override val baseUrl = PepperApi.BASE
    override val lang = "zh"
    override val supportsLatest = true

    override fun popularMangaRequest(page: Int): Request =
        Request.Builder().url(PepperApi.indexUrl(page)).headers(headers).get().build()

    override fun popularMangaParse(response: Response): MangasPage = singleSeries(response)

    override fun searchMangaRequest(page: Int, query: String, filters: FilterList): Request =
        Request.Builder().url(PepperApi.indexUrl(page, query.trim())).headers(headers).get().build()

    override fun searchMangaParse(response: Response): MangasPage = singleSeries(response)

    override fun latestUpdatesRequest(page: Int): Request =
        Request.Builder().url(PepperApi.indexUrl(page)).headers(headers).get().build()

    override fun latestUpdatesParse(response: Response): MangasPage = singleSeries(response)

    private fun singleSeries(response: Response): MangasPage {
        val query = response.request.url.queryParameter("q").orEmpty()
        if (!PepperApi.matchesQuery(query)) return MangasPage(emptyList(), false)
        val p = response.request.url.queryParameter("p")
        if (p != null && p != "1") return MangasPage(emptyList(), false)
        val episodes = PepperApi.parseEpisodes(response.body!!.string())
        if (episodes.isEmpty()) return MangasPage(emptyList(), false)
        val cover = episodes.firstOrNull()?.let { PepperApi.coverUrl(it) } ?: ""
        val manga = SManga.create().apply {
            title = "小辣椒与萝卜头"
            url = "/0_sources/episodes.json"
            author = PepperApi.AUTHOR
            description = "David Revoy 原作；中文翻译见各话署名页。CC BY 4.0 https://creativecommons.org/licenses/by/4.0/"
            thumbnail_url = cover
            initialized = true
        }
        return MangasPage(listOf(manga), false)
    }

    override fun mangaDetailsRequest(manga: SManga): Request =
        Request.Builder().url(PepperApi.INDEX).headers(headers).get().build()

    override fun mangaDetailsParse(response: Response): SManga {
        val episodes = PepperApi.parseEpisodes(response.body!!.string())
        return SManga.create().apply {
            title = "小辣椒与萝卜头"
            url = "/0_sources/episodes.json"
            author = PepperApi.AUTHOR
            description = "David Revoy 原作；中文翻译见各话署名页。CC BY 4.0 https://creativecommons.org/licenses/by/4.0/"
            thumbnail_url = episodes.firstOrNull()?.let { PepperApi.coverUrl(it) } ?: ""
            initialized = true
        }
    }

    override fun chapterListRequest(manga: SManga): Request =
        Request.Builder().url(PepperApi.INDEX).headers(headers).get().build()

    override fun chapterListParse(response: Response): List<SChapter> {
        val episodes = PepperApi.parseEpisodes(response.body!!.string())
        return episodes.map { episode ->
            SChapter.create().apply {
                name = "第" + episode.number + "话"
                url = "/0_sources/episodes.json?episode=" + episode.dir
                chapter_number = episode.number.toFloat()
            }
        }
    }

    override fun pageListRequest(chapter: SChapter): Request {
        val dir = PepperApi.episodeDirFromUrl(chapter.url)
            ?: throw IllegalArgumentException("Invalid chapter url: ${chapter.url}")
        val url = PepperApi.episodeIndexUrl(dir).toHttpUrl()
        return Request.Builder().url(url).headers(headers).get().build()
    }

    override fun pageListParse(response: Response): List<Page> {
        val dir = response.request.url.queryParameter("episode")
        val episodes = PepperApi.parseEpisodes(response.body!!.string())
        val episode = episodes.firstOrNull { it.dir == dir && PepperApi.episodeDirFromUrl(response.request.url.toString()) == it.dir }
            ?: throw IllegalStateException("Episode not found: $dir")
        return (0..episode.total).map { i ->
            Page(i, imageUrl = PepperApi.pageUrl(episode, i))
        }
    }

    override fun imageUrlParse(response: Response): String =
        throw UnsupportedOperationException("Image URLs are already set in pageListParse")
}
