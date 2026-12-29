# Run after a production Jekyll build with the github-pages bundle.
require "json"
require "nokogiri"
require "uri"
require "yaml"

config = YAML.safe_load_file("_config.yml")
root = config.fetch("url") + "/"
site = File.expand_path("../_site", __dir__)
robots = File.read(File.join(site, "robots.txt"))
abort "Missing sitemap directive" unless robots.lines.map(&:strip).include?("Sitemap: #{root}sitemap.xml")
abort "Unexpected crawl restriction" if robots.match?(/^\s*Disallow:\s*\//i)

xml = Nokogiri::XML(File.read(File.join(site, "sitemap.xml"))) { |c| c.strict.nonet }
urls = xml.remove_namespaces!.xpath("/urlset/url/loc").map(&:text)
abort "Duplicate sitemap entries" unless urls == urls.uniq
pages = Dir.glob("**/*.html", base: site).map { |path| root + path.delete_suffix("index.html") }
excluded = %w[404.html page2/ saved/ analytics/].map { |path| root + path }
expected = pages - excluded
abort "Missing pages: #{expected - urls}" unless (expected - urls).empty?
abort "Excluded URL in sitemap" unless (excluded & urls).empty?
abort "Invalid sitemap host" unless urls.all? { |url| url.start_with?(root) }

posts = 0
pages.each do |url|
  path = url.delete_prefix(root)
  path += "index.html" if path.empty? || path.end_with?("/")
  html = Nokogiri::HTML(File.read(File.join(site, path)))
  head = html.at_css("head")
  blocked = head.css('meta[name="robots"]').any? { |tag| tag["content"].match?(/\bnoindex\b/i) }
  abort "#{url} unexpected index policy" unless excluded.include?(url) == blocked
  next if blocked

  ["title", 'meta[name="description"]', 'link[rel="canonical"]', 'meta[property="og:url"]'].each do |selector|
    nodes = head.css(selector)
    abort "#{url} needs one #{selector}" unless nodes.size == 1
    node = nodes.first
    value = node["href"] || node["content"] || node.text
    abort "#{url} empty #{selector}" if value.strip.empty?
    abort "#{url} wrong #{selector}: #{value}" if selector.match?(/canonical|og:url/) && value != url
  end

  if url == root
    abort "Home title" unless head.at_css("title").text == config.fetch("home_title")
    {"google" => "google-site-verification", "bing" => "msvalidate.01"}.each do |key, name|
      code = config.dig("webmaster_verifications", key).to_s
      actual = head.css("meta[name='#{name}']").map { |node| node["content"] }
      abort "Unexpected #{key} verification" unless actual == (code.empty? ? [] : [code])
    end
  end

  article = html.at_css("article.post")
  next unless url == root || article
  scripts = head.css('script[type="application/ld+json"]')
  abort "#{url} structured data count" unless scripts.size == 1
  data = JSON.parse(scripts.first.text)
  abort "#{url} structured data" unless data["url"] == url && data["@type"] == (article ? "BlogPosting" : "WebSite")
  abort "#{url} author" unless data.dig("author", "name") == config.fetch("author_name")
  if article
    posts += 1
    abort "#{url} headline" if data["headline"].to_s.empty?
    links = html.css("nav.keep a").map { |link| URI.join(url, link["href"]).to_s }
    abort "#{url} related links" unless links.uniq == links && !links.include?(url) && (links - urls).empty?
  else
    abort "Missing author profiles" if data.dig("author", "sameAs").to_a.empty?
  end
end
abort "No posts found" if posts.zero?
puts "SEO checks passed for #{posts} posts, #{urls.size} sitemap entries and #{excluded.size} exclusions."

catalogue = JSON.parse(File.read(File.join(site, "assets/data/atlas.json"))).fetch("entries")
paths = catalogue.map { |entry| entry.fetch("path") }
abort "Duplicate analytics path" unless paths.uniq == paths
abort "Missing article in catalogue" unless catalogue.count { |e| %w[post guide].include?(e["kind"]) } == posts
paths.each do |path|
  abort "Unpublished analytics path" unless expected.include?(config.fetch("url") + path)
end
pages.each do |url|
  path = URI.parse(url).path
  filename = path.end_with?("/") ? path + "index.html" : path
  count = File.read(File.join(site, filename)).scan('src="/assets/js/atlas.js"').size
  abort "Check analytics tag on #{url}" unless count == (paths.include?(path) ? 1 : 0)
end
puts "Site Atlas checked #{paths.size} pages."
